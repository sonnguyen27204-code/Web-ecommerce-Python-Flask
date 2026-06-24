from bson import ObjectId
from datetime import datetime
import bcrypt
from flask import Blueprint, request, jsonify
from database import users_collection
from utils.auth import token_required, admin_required, invalidate_all_user_tokens

users_bp = Blueprint('users', __name__)

def serialize_user(user):
    user['_id'] = str(user['_id'])
    if 'password' in user:
        del user['password']
    return user

def serialize_users(users):
    return [serialize_user(user) for user in users]

@users_bp.route('', methods=['GET'])
@users_bp.route('/', methods=['GET'])
@admin_required
def get_all_users(current_user):
    try:
        page = int(request.args.get('page', 1))
        limit = int(request.args.get('limit', 10))
    except (ValueError, TypeError):
        page = 1
        limit = 10
    skip = (page - 1) * limit

    role = request.args.get('role', '').strip()
    is_active_raw = request.args.get('is_active', '').strip()

    query = {}
    if role:
        query['role'] = role
    if is_active_raw and is_active_raw.lower() in ('true', 'false'):
        query['is_active'] = is_active_raw.lower() == 'true'

    users = list(users_collection.find(query).skip(skip).limit(limit))
    total = users_collection.count_documents(query)

    return jsonify({
        'users': serialize_users(users),
        'total': total,
        'page': page,
        'limit': limit,
        'pages': (total + limit - 1) // limit
    }), 200

@users_bp.route('/<user_id>', methods=['GET'])
@admin_required
def get_user(current_user, user_id):
    try:
        user = users_collection.find_one({'_id': ObjectId(user_id)})
    except:
        return jsonify({'error': 'Invalid user ID'}), 400
    
    if not user:
        return jsonify({'error': 'User not found'}), 404
    
    return jsonify({'user': serialize_user(user)}), 200

@users_bp.route('/profile', methods=['GET'])
@token_required
def get_profile(current_user):
    return jsonify({'user': current_user}), 200

@users_bp.route('/profile', methods=['PUT'])
@token_required
def update_profile(current_user):
    data = request.get_json()
    
    allowed_fields = ['username', 'email', 'full_name', 'phone', 'address', 'avatar', 'addresses']
    update_data = {}
    
    for field in allowed_fields:
        if field in data:
            update_data[field] = data[field]
    
    if 'email' in update_data and update_data['email'] != current_user['email']:
        existing = users_collection.find_one({'email': update_data['email'].lower()})
        if existing and str(existing['_id']) != current_user['_id']:
            return jsonify({'error': 'Email already in use'}), 409
    
    update_data['updated_at'] = datetime.utcnow()
    
    users_collection.update_one(
        {'_id': ObjectId(current_user['_id'])},
        {'$set': update_data}
    )
    
    updated_user = users_collection.find_one({'_id': ObjectId(current_user['_id'])})
    return jsonify({
        'message': 'Profile updated successfully',
        'user': serialize_user(updated_user)
    }), 200

@users_bp.route('/password', methods=['PUT'])
@token_required
def change_password(current_user):
    data = request.get_json()
    
    if not data.get('current_password') or not data.get('new_password'):
        return jsonify({'error': 'Current and new password are required'}), 400
    
    user = users_collection.find_one({'_id': ObjectId(current_user['_id'])})
    
    if not bcrypt.checkpw(data['current_password'].encode('utf-8'), user['password'].encode('utf-8')):
        return jsonify({'error': 'Current password is incorrect'}), 401
    
    hashed_password = bcrypt.hashpw(
        data['new_password'].encode('utf-8'),
        bcrypt.gensalt()
    ).decode('utf-8')
    
    users_collection.update_one(
        {'_id': ObjectId(current_user['_id'])},
        {'$set': {'password': hashed_password, 'updated_at': datetime.utcnow()}}
    )
    
    return jsonify({'message': 'Password changed successfully'}), 200

@users_bp.route('/<user_id>', methods=['PUT'])
@admin_required
def update_user(current_user, user_id):
    try:
        target_user = users_collection.find_one({'_id': ObjectId(user_id)})
    except:
        return jsonify({'error': 'Invalid user ID'}), 400

    if not target_user:
        return jsonify({'error': 'User not found'}), 404

    data = request.get_json()
    allowed_fields = ['username', 'email', 'role', 'is_active', 'full_name', 'phone', 'address']
    update_data = {}

    for field in allowed_fields:
        if field in data:
            update_data[field] = data[field]

    update_data['updated_at'] = datetime.utcnow()

    users_collection.update_one(
        {'_id': ObjectId(user_id)},
        {'$set': update_data}
    )

    # Nếu thay đổi is_active hoặc role -> kick user ngay lập tức
    security_change = False
    if 'is_active' in update_data:
        old_active = target_user.get('is_active', True)
        new_active = update_data['is_active']
        if old_active != new_active:
            security_change = True

    if 'role' in update_data:
        old_role = target_user.get('role', 'user')
        new_role = update_data['role']
        if old_role != new_role:
            security_change = True

    if security_change:
        invalidate_all_user_tokens(user_id)

    updated_user = users_collection.find_one({'_id': ObjectId(user_id)})
    return jsonify({
        'message': 'User updated successfully',
        'user': serialize_user(updated_user),
        'force_logout': security_change
    }), 200

@users_bp.route('/<user_id>', methods=['DELETE'])
@admin_required
def delete_user(current_user, user_id):
    if str(current_user['_id']) == user_id:
        return jsonify({'error': 'Cannot delete your own account'}), 400
    
    try:
        result = users_collection.delete_one({'_id': ObjectId(user_id)})
    except:
        return jsonify({'error': 'Invalid user ID'}), 400
    
    if result.deleted_count == 0:
        return jsonify({'error': 'User not found'}), 404
    
    return jsonify({'message': 'User deleted successfully'}), 200

@users_bp.route('/<user_id>/force-logout', methods=['POST'])
@admin_required
def force_logout_user(current_user, user_id):
    """Đăng xuất cưỡng bức user - invalidate tất cả token của họ."""
    try:
        target_user = users_collection.find_one({'_id': ObjectId(user_id)})
    except:
        return jsonify({'error': 'Invalid user ID'}), 400

    if not target_user:
        return jsonify({'error': 'User not found'}), 404

    if str(current_user['_id']) == user_id:
        return jsonify({'error': 'Cannot force-logout your own account'}), 400

    invalidate_all_user_tokens(user_id)

    return jsonify({
        'message': f'User {target_user["username"]} has been forced to logout'
    }), 200


@users_bp.route('/stats', methods=['GET'])
@admin_required
def get_user_stats(current_user):
    total_users = users_collection.count_documents({})
    admin_count = users_collection.count_documents({'role': 'admin'})
    regular_users = users_collection.count_documents({'role': 'user'})
    active_users = users_collection.count_documents({'is_active': True})
    
    return jsonify({
        'total_users': total_users,
        'admin_count': admin_count,
        'regular_users': regular_users,
        'active_users': active_users
    }), 200
