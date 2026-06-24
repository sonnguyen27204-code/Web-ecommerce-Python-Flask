import functools
import hashlib
import jwt
from datetime import datetime, timedelta
from flask import request, jsonify, current_app
from bson import ObjectId
from database import users_collection, token_blacklist_collection

JWT_ALGORITHM = 'HS256'
JWT_EXPIRES_HOURS = 24


def hash_token(token: str) -> str:
    """Hash token để lưu blacklist (không lưu plain token)."""
    return hashlib.sha256(token.encode('utf-8')).hexdigest()


def generate_token(user_id: str, role: str, token_version: int) -> str:
    """Tạo JWT có kèm token_version."""
    payload = {
        'user_id': user_id,
        'role': role,
        'token_version': token_version,
        'iat': datetime.utcnow(),
        'exp': datetime.utcnow() + timedelta(hours=JWT_EXPIRES_HOURS)
    }
    return jwt.encode(
        payload,
        current_app.config['JWT_SECRET_KEY'],
        algorithm=JWT_ALGORITHM
    )


def blacklist_token(token: str, user_id: str, reason: str = 'logout'):
    """Thêm token vào blacklist."""
    try:
        token_hash = hash_token(token)
        decoded = jwt.decode(
            token,
            current_app.config['JWT_SECRET_KEY'],
            algorithms=[JWT_ALGORITHM],
            options={'verify_exp': False}
        )
        expires_at = datetime.fromtimestamp(decoded.get('exp', 0))
        token_blacklist_collection.update_one(
            {'token_hash': token_hash},
            {'$set': {
                'token_hash': token_hash,
                'user_id': user_id,
                'reason': reason,
                'blacklisted_at': datetime.utcnow(),
                'expires_at': expires_at
            }},
            upsert=True
        )
        return True
    except Exception as e:
        print(f"Blacklist error: {e}")
        return False


def invalidate_all_user_tokens(user_id: str):
    """Tăng token_version -> mọi token cũ đều fail ngay lập tức."""
    try:
        users_collection.update_one(
            {'_id': ObjectId(user_id)},
            {'$inc': {'token_version': 1}}
        )
        return True
    except Exception as e:
        print(f"Invalidate error: {e}")
        return False


def token_required(f):
    """Middleware check token - 3 lớp bảo mật:
    1. Token signature + expiry
    2. User còn active không
    3. Token version còn khớp không
    4. Token có trong blacklist không
    """
    @functools.wraps(f)
    def decorated(*args, **kwargs):
        token = None

        if 'Authorization' in request.headers:
            auth_header = request.headers['Authorization']
            if auth_header.startswith('Bearer '):
                token = auth_header.split(' ')[1]

        if not token:
            return jsonify({
                'error': 'Token is missing',
                'code': 'TOKEN_MISSING'
            }), 401

        try:
            data = jwt.decode(
                token,
                current_app.config['JWT_SECRET_KEY'],
                algorithms=[JWT_ALGORITHM]
            )
        except jwt.ExpiredSignatureError:
            return jsonify({
                'error': 'Token has expired',
                'code': 'TOKEN_EXPIRED'
            }), 401
        except jwt.InvalidTokenError:
            return jsonify({
                'error': 'Invalid token',
                'code': 'TOKEN_INVALID'
            }), 401

        user_id = data.get('user_id')
        token_version = data.get('token_version', 0)

        if not user_id:
            return jsonify({
                'error': 'Invalid token payload',
                'code': 'TOKEN_INVALID'
            }), 401

        # Lớp 1: Check blacklist (nhanh nhất)
        token_hash = hash_token(token)
        if token_blacklist_collection.find_one({'token_hash': token_hash}):
            return jsonify({
                'error': 'Phiên đăng nhập đã bị hủy',
                'code': 'TOKEN_REVOKED',
                'message': 'Token của bạn đã bị vô hiệu. Vui lòng đăng nhập lại.'
            }), 401

        # Lớp 2: Tìm user
        try:
            current_user = users_collection.find_one({'_id': ObjectId(user_id)})
        except Exception:
            current_user = None

        if not current_user:
            return jsonify({
                'error': 'User not found',
                'code': 'USER_NOT_FOUND'
            }), 401

        # Lớp 3: User còn active không
        if current_user.get('is_active') is False:
            return jsonify({
                'error': 'Tài khoản đã bị vô hiệu hóa',
                'code': 'ACCOUNT_DISABLED',
                'message': 'Tài khoản của bạn đã bị admin vô hiệu hóa. Vui lòng liên hệ hỗ trợ.'
            }), 401

        # Lớp 4: Token version còn khớp không (admin tăng version -> kick ngay)
        user_token_version = current_user.get('token_version', 0)
        if token_version < user_token_version:
            return jsonify({
                'error': 'Phiên đăng nhập đã hết hạn',
                'code': 'TOKEN_VERSION_INVALID',
                'message': 'Phiên làm việc của bạn đã bị kết thúc bởi quản trị viên. Vui lòng đăng nhập lại.'
            }), 401

        # Lớp 5: Role trong token phải khớp với DB (admin bị hạ role)
        token_role = data.get('role')
        current_role = current_user.get('role', 'user')
        if token_role != current_role:
            return jsonify({
                'error': 'Quyền truy cập đã thay đổi',
                'code': 'ROLE_CHANGED',
                'message': 'Quyền của bạn đã bị thay đổi. Vui lòng đăng nhập lại.'
            }), 401

        current_user['_id'] = str(current_user['_id'])

        # Luôn xóa password (có thể là bytes từ DB) trước khi trả về
        current_user.pop('password', None)

        return f(current_user, *args, **kwargs)

    return decorated


def admin_required(f):
    @functools.wraps(f)
    @token_required
    def decorated(current_user, *args, **kwargs):
        if current_user.get('role') != 'admin':
            return jsonify({'error': 'Admin access required'}), 403
        return f(current_user, *args, **kwargs)

    return decorated