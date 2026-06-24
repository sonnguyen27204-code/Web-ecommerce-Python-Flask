from bson import ObjectId
from datetime import datetime, timedelta
import bcrypt
import jwt
from flask import Blueprint, request, jsonify, current_app
from database import users_collection
from utils.auth import token_required, generate_token, invalidate_all_user_tokens, blacklist_token
from marshmallow import ValidationError
from utils.validators import (
    UserRegisterSchema,
    UserLoginSchema,
)

auth_bp = Blueprint('auth', __name__)

def serialize_user(user):
    """Convert MongoDB document to JSON-serializable dict"""
    user['_id'] = str(user['_id'])
    if 'password' in user:
        del user['password']
    if 'token_version' in user:
        del user['token_version']
    return user

@auth_bp.route('/register', methods=['POST'])
def register():
    schema = UserRegisterSchema()
    try:
        data = schema.load(request.get_json())
    except ValidationError as err:
        return jsonify({'error': 'Validation failed', 'details': err.messages}), 400

    # Check if user already exists
    if users_collection.find_one({'email': data['email'].lower()}):
        return jsonify({'error': 'Email already registered'}), 409

    if users_collection.find_one({'username': data['username']}):
        return jsonify({'error': 'Username already taken'}), 409

    # Hash password
    hashed_password = bcrypt.hashpw(
        data['password'].encode('utf-8'),
        bcrypt.gensalt()
    ).decode('utf-8')

    # Create user
    new_user = {
        'username': data['username'],
        'email': data['email'].lower(),
        'password': hashed_password,
        'full_name': data.get('full_name', ''),
        'role': 'user',
        'phone': data.get('phone', ''),
        'address': '',
        'avatar': '',
        'created_at': datetime.utcnow(),
        'updated_at': datetime.utcnow(),
        'is_active': True,
        'token_version': 0,
        'email_verified': True,
        'auth_provider': 'password',
    }

    result = users_collection.insert_one(new_user)
    new_user['_id'] = result.inserted_id

    # Generate token với version
    token = generate_token(
        str(result.inserted_id),
        new_user['role'],
        new_user['token_version']
    )

    return jsonify({
        'message': 'Registration successful',
        'user': serialize_user(new_user),
        'token': token
    }), 201

@auth_bp.route('/login', methods=['POST'])
def login():
    schema = UserLoginSchema()
    try:
        data = schema.load(request.get_json())
    except ValidationError as err:
        return jsonify({'error': 'Validation failed', 'details': err.messages}), 400

    user = users_collection.find_one({'email': data['email'].lower()})

    if not user:
        return jsonify({'error': 'Invalid email or password'}), 401

    # Handle both bytes and str password (DB inconsistency fix)
    stored_pw = user['password']
    if isinstance(stored_pw, str):
        stored_pw_bytes = stored_pw.encode('utf-8')
    else:
        stored_pw_bytes = stored_pw

    if not bcrypt.checkpw(data['password'].encode('utf-8'), stored_pw_bytes):
        return jsonify({'error': 'Invalid email or password'}), 401

    if not user.get('is_active', True):
        return jsonify({
            'error': 'Account is deactivated. Please contact support.',
            'code': 'ACCOUNT_DISABLED'
        }), 403

    token = generate_token(
        str(user['_id']),
        user.get('role', 'user'),
        user.get('token_version', 0)
    )

    return jsonify({
        'message': 'Login successful',
        'user': serialize_user(user),
        'token': token
    }), 200

@auth_bp.route('/me', methods=['GET'])
@token_required
def get_current_user(current_user):
    return jsonify({
        'user': current_user,
        'success': True
    }), 200

@auth_bp.route('/refresh', methods=['POST'])
@token_required
def refresh_token(current_user):
    token = generate_token(
        current_user['_id'],
        current_user.get('role', 'user'),
        current_user.get('token_version', 0)
    )

    return jsonify({
        'message': 'Token refreshed',
        'token': token
    }), 200

@auth_bp.route('/logout', methods=['POST'])
@token_required
def logout(current_user):
    """Đăng xuất - blacklist token hiện tại."""
    token = None
    if 'Authorization' in request.headers:
        auth_header = request.headers['Authorization']
        if auth_header.startswith('Bearer '):
            token = auth_header.split(' ')[1]
    if token:
        blacklist_token(token, current_user['_id'], 'logout')
    return jsonify({'message': 'Logged out successfully'}), 200
