from flask import Blueprint, request, jsonify
from bson import ObjectId
from datetime import datetime, timezone
from database import addresses_collection, users_collection
from utils.auth import token_required

addresses_bp = Blueprint('addresses', __name__)


def serialize_address(addr):
    addr['_id'] = str(addr['_id'])
    if 'user_id' in addr and isinstance(addr['user_id'], ObjectId):
        addr['user_id'] = str(addr['user_id'])
    return addr


# GET /api/addresses — Lấy tất cả địa chỉ của user đang login
@addresses_bp.route('', methods=['GET'])
@token_required
def get_addresses(current_user):
    user_id = str(current_user['_id'])
    addresses = list(addresses_collection.find({'user_id': user_id}).sort('is_default', -1))
    return jsonify({
        'addresses': [serialize_address(a) for a in addresses]
    }), 200


# GET /api/addresses/<address_id> — Lấy 1 địa chỉ
@addresses_bp.route('/<address_id>', methods=['GET'])
@token_required
def get_address(current_user, address_id):
    user_id = str(current_user['_id'])
    try:
        addr = addresses_collection.find_one({'_id': ObjectId(address_id), 'user_id': user_id})
    except:
        return jsonify({'error': 'Invalid address ID'}), 400

    if not addr:
        return jsonify({'error': 'Address not found'}), 404

    return jsonify({'address': serialize_address(addr)}), 200


# POST /api/addresses — Thêm địa chỉ mới
@addresses_bp.route('', methods=['POST'])
@token_required
def add_address(current_user):
    data = request.get_json()
    user_id = str(current_user['_id'])

    name = data.get('name', '').strip()
    phone = data.get('phone', '').strip()
    address = data.get('address', '').strip()
    city = data.get('city', '').strip()
    district = data.get('district', '').strip()
    is_default = bool(data.get('is_default', False))

    if not name or not phone or not address:
        return jsonify({'error': 'name, phone, address là bắt buộc'}), 400

    if is_default:
        addresses_collection.update_many(
            {'user_id': user_id},
            {'$set': {'is_default': False}}
        )

    now = datetime.now(timezone.utc)
    new_addr = {
        'user_id': user_id,
        'name': name,
        'phone': phone,
        'address': address,
        'city': city,
        'district': district,
        'is_default': is_default,
        'created_at': now,
        'updated_at': now,
    }

    result = addresses_collection.insert_one(new_addr)
    new_addr['_id'] = result.inserted_id

    return jsonify({
        'message': 'Thêm địa chỉ thành công',
        'address': serialize_address(new_addr)
    }), 201


# PUT /api/addresses/<address_id> — Cập nhật địa chỉ
@addresses_bp.route('/<address_id>', methods=['PUT'])
@token_required
def update_address(current_user, address_id):
    data = request.get_json()
    user_id = str(current_user['_id'])

    try:
        addr = addresses_collection.find_one({'_id': ObjectId(address_id), 'user_id': user_id})
    except:
        return jsonify({'error': 'Invalid address ID'}), 400

    if not addr:
        return jsonify({'error': 'Address not found'}), 404

    name = data.get('name', addr['name']).strip()
    phone = data.get('phone', addr['phone']).strip()
    address = data.get('address', addr['address']).strip()
    city = data.get('city', addr.get('city', '')).strip()
    district = data.get('district', addr.get('district', '')).strip()
    is_default = data.get('is_default', addr.get('is_default', False))

    if not name or not phone or not address:
        return jsonify({'error': 'name, phone, address là bắt buộc'}), 400

    if is_default and not addr.get('is_default'):
        addresses_collection.update_many(
            {'user_id': user_id},
            {'$set': {'is_default': False}}
        )

    update_data = {
        'name': name,
        'phone': phone,
        'address': address,
        'city': city,
        'district': district,
        'is_default': is_default,
        'updated_at': datetime.now(timezone.utc),
    }

    addresses_collection.update_one(
        {'_id': ObjectId(address_id)},
        {'$set': update_data}
    )

    updated = addresses_collection.find_one({'_id': ObjectId(address_id)})
    return jsonify({
        'message': 'Cập nhật địa chỉ thành công',
        'address': serialize_address(updated)
    }), 200


# DELETE /api/addresses/<address_id> — Xóa địa chỉ
@addresses_bp.route('/<address_id>', methods=['DELETE'])
@token_required
def delete_address(current_user, address_id):
    user_id = str(current_user['_id'])

    try:
        addr = addresses_collection.find_one({'_id': ObjectId(address_id), 'user_id': user_id})
    except:
        return jsonify({'error': 'Invalid address ID'}), 400

    if not addr:
        return jsonify({'error': 'Address not found'}), 404

    was_default = addr.get('is_default', False)
    addresses_collection.delete_one({'_id': ObjectId(address_id)})

    if was_default:
        first_addr = addresses_collection.find_one({'user_id': user_id})
        if first_addr:
            addresses_collection.update_one(
                {'_id': first_addr['_id']},
                {'$set': {'is_default': True, 'updated_at': datetime.now(timezone.utc)}}
            )

    return jsonify({'message': 'Xóa địa chỉ thành công'}), 200


# PUT /api/addresses/<address_id>/default — Đặt làm mặc định
@addresses_bp.route('/<address_id>/default', methods=['PUT'])
@token_required
def set_default_address(current_user, address_id):
    user_id = str(current_user['_id'])

    try:
        addr = addresses_collection.find_one({'_id': ObjectId(address_id), 'user_id': user_id})
    except:
        return jsonify({'error': 'Invalid address ID'}), 400

    if not addr:
        return jsonify({'error': 'Address not found'}), 404

    now = datetime.now(timezone.utc)
    addresses_collection.update_many(
        {'user_id': user_id},
        {'$set': {'is_default': False, 'updated_at': now}}
    )
    addresses_collection.update_one(
        {'_id': ObjectId(address_id)},
        {'$set': {'is_default': True, 'updated_at': now}}
    )

    return jsonify({'message': 'Đặt địa chỉ mặc định thành công'}), 200
