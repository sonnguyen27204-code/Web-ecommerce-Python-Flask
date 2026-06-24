from bson import ObjectId
from datetime import datetime, timezone
from flask import Blueprint, request, jsonify
from database import coupons_collection, orders_collection
from utils.auth import admin_required

coupons_bp = Blueprint('coupons', __name__)


def serialize_coupon(coupon):
    coupon['_id'] = str(coupon['_id'])
    if 'created_by' in coupon and isinstance(coupon['created_by'], ObjectId):
        coupon['created_by'] = str(coupon['created_by'])
    return coupon


# === USER ROUTES ===

@coupons_bp.route('/validate', methods=['POST'])
def validate_coupon():
    data = request.get_json()
    code = (data.get('code') or '').strip().upper()

    if not code:
        return jsonify({'error': 'Mã coupon không được để trống'}), 400

    coupon = coupons_collection.find_one({'code': code, 'is_active': True})
    if not coupon:
        return jsonify({'error': 'Mã coupon không hợp lệ'}), 404

    now = datetime.now(timezone.utc)
    starts_at = coupon.get('starts_at')
    expires_at = coupon.get('expires_at')
    # Chuẩn hóa timezone (MongoDB lưu naive datetime)
    if hasattr(starts_at, 'tzinfo') and starts_at.tzinfo is None:
        starts_at = starts_at.replace(tzinfo=timezone.utc)
    if hasattr(expires_at, 'tzinfo') and expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    if starts_at and hasattr(starts_at, '__gt__') and starts_at > now:
        return jsonify({'error': 'Coupon chưa có hiệu lực'}), 400
    if expires_at and hasattr(expires_at, '__lt__') and expires_at < now:
        return jsonify({'error': 'Coupon đã hết hạn'}), 400

    usage_count = orders_collection.count_documents({'coupon_code': code})
    if coupon.get('usage_limit') and usage_count >= coupon['usage_limit']:
        return jsonify({'error': 'Coupon đã hết lượt sử dụng'}), 400

    return jsonify({
        'valid': True,
        'coupon': serialize_coupon(coupon),
        'discount': coupon.get('discount_value', 0),
        'discount_type': coupon.get('discount_type', 'percent'),
        'max_discount': coupon.get('max_discount'),
        'min_order_value': coupon.get('min_order_value', 0)
    }), 200


# === ADMIN ROUTES ===

@coupons_bp.route('', methods=['GET'])
@admin_required
def get_all_coupons(current_user):
    page = int(request.args.get('page', 1))
    limit = int(request.args.get('limit', 20))
    skip = (page - 1) * limit
    is_active = request.args.get('is_active')

    query = {}
    if is_active is not None:
        query['is_active'] = is_active.lower() == 'true'

    coupons = list(coupons_collection.find(query).sort('created_at', -1).skip(skip).limit(limit))
    total = coupons_collection.count_documents(query)

    enriched = []
    now = datetime.now(timezone.utc)
    for c in coupons:
        c = serialize_coupon(c)
        code = c['code']
        c['usage_count'] = orders_collection.count_documents({'coupon_code': code})
        # expires_at có thể là datetime (chưa serialize) hoặc string (sau serialize_coupon)
        expires_at = c.get('expires_at')
        starts_at = c.get('starts_at')
        # Chuẩn hóa: MongoDB lưu naive datetime, cần aware để so sánh
        if hasattr(expires_at, 'tzinfo') and expires_at.tzinfo is None:
            expires_at = expires_at.replace(tzinfo=timezone.utc)
        if hasattr(starts_at, 'tzinfo') and starts_at.tzinfo is None:
            starts_at = starts_at.replace(tzinfo=timezone.utc)
        c['is_expired'] = bool(expires_at) and (expires_at < now if hasattr(expires_at, '__lt__') else False)
        c['is_not_started'] = bool(starts_at) and (starts_at > now if hasattr(starts_at, '__gt__') else False)
        enriched.append(c)

    return jsonify({
        'coupons': enriched,
        'total': total,
        'page': page,
        'limit': limit,
        'pages': (total + limit - 1) // limit if total > 0 else 0
    }), 200


@coupons_bp.route('/<coupon_id>', methods=['GET'])
@admin_required
def get_coupon(current_user, coupon_id):
    try:
        coupon = coupons_collection.find_one({'_id': ObjectId(coupon_id)})
    except:
        return jsonify({'error': 'Invalid coupon ID'}), 400

    if not coupon:
        return jsonify({'error': 'Coupon not found'}), 404

    coupon = serialize_coupon(coupon)
    coupon['usage_count'] = orders_collection.count_documents({'coupon_code': coupon['code']})
    return jsonify({'coupon': coupon}), 200


@coupons_bp.route('', methods=['POST'])
@admin_required
def create_coupon(current_user):
    data = request.get_json()

    code = (data.get('code') or '').strip().upper()
    if not code:
        return jsonify({'error': 'Mã coupon là bắt buộc'}), 400

    if coupons_collection.find_one({'code': code}):
        return jsonify({'error': 'Mã coupon đã tồn tại'}), 409

    discount_type = data.get('discount_type', 'percent')
    discount_value = float(data.get('discount_value', 0))

    if discount_type == 'percent' and (discount_value < 1 or discount_value > 100):
        return jsonify({'error': 'Phần trăm giảm giá phải từ 1-100'}), 400
    if discount_type == 'fixed' and discount_value <= 0:
        return jsonify({'error': 'Số tiền giảm phải lớn hơn 0'}), 400

    def _parse_iso(v):
        if not v:
            return None
        try:
            if isinstance(v, str) and v.endswith('Z'):
                v = v[:-1] + '+00:00'
            return datetime.fromisoformat(v)
        except (ValueError, AttributeError):
            return None

    new_coupon = {
        'code': code,
        'description': data.get('description', ''),
        'discount_type': discount_type,
        'discount_value': discount_value,
        'max_discount': float(data.get('max_discount', 0)) if data.get('max_discount') else None,
        'min_order_value': float(data.get('min_order_value', 0)),
        'usage_limit': int(data.get('usage_limit', 0)) if data.get('usage_limit') else None,
        'usage_per_user': int(data.get('usage_per_user', 1)),
        'is_active': data.get('is_active', True),
        'starts_at': _parse_iso(data.get('starts_at')),
        'expires_at': _parse_iso(data.get('expires_at')),
        'applicable_categories': data.get('applicable_categories', []),
        'applicable_products': data.get('applicable_products', []),
        'created_at': datetime.now(timezone.utc),
        'updated_at': datetime.now(timezone.utc),
        'created_by': ObjectId(current_user['_id'])
    }

    result = coupons_collection.insert_one(new_coupon)
    new_coupon['_id'] = result.inserted_id

    return jsonify({
        'message': 'Coupon created successfully',
        'coupon': serialize_coupon(new_coupon)
    }), 201


@coupons_bp.route('/<coupon_id>', methods=['PUT'])
@admin_required
def update_coupon(current_user, coupon_id):
    try:
        coupon = coupons_collection.find_one({'_id': ObjectId(coupon_id)})
    except:
        return jsonify({'error': 'Invalid coupon ID'}), 400

    if not coupon:
        return jsonify({'error': 'Coupon not found'}), 404

    data = request.get_json()

    allowed_fields = [
        'description', 'discount_type', 'discount_value', 'max_discount',
        'min_order_value', 'usage_limit', 'usage_per_user', 'is_active',
        'starts_at', 'expires_at', 'applicable_categories', 'applicable_products'
    ]

    update_data = {}
    for field in allowed_fields:
        if field in data:
            if field in ('starts_at', 'expires_at') and data[field]:
                try:
                    val = data[field]
                    if isinstance(val, str) and val.endswith('Z'):
                        val = val[:-1] + '+00:00'
                    update_data[field] = datetime.fromisoformat(val)
                except (ValueError, AttributeError):
                    return jsonify({'error': f'Invalid date format for {field}'}), 400
            elif field in ('discount_value', 'max_discount', 'min_order_value'):
                update_data[field] = float(data[field]) if data[field] else None
            elif field in ('usage_limit', 'usage_per_user'):
                update_data[field] = int(data[field]) if data[field] else None
            else:
                update_data[field] = data[field]

    update_data['updated_at'] = datetime.now(timezone.utc)

    coupons_collection.update_one(
        {'_id': ObjectId(coupon_id)},
        {'$set': update_data}
    )

    updated = coupons_collection.find_one({'_id': ObjectId(coupon_id)})
    updated = serialize_coupon(updated)
    updated['usage_count'] = orders_collection.count_documents({'coupon_code': updated['code']})

    return jsonify({
        'message': 'Coupon updated successfully',
        'coupon': updated
    }), 200


@coupons_bp.route('/<coupon_id>', methods=['DELETE'])
@admin_required
def delete_coupon(current_user, coupon_id):
    try:
        result = coupons_collection.delete_one({'_id': ObjectId(coupon_id)})
    except:
        return jsonify({'error': 'Invalid coupon ID'}), 400

    if result.deleted_count == 0:
        return jsonify({'error': 'Coupon not found'}), 404

    return jsonify({'message': 'Coupon deleted successfully'}), 200


@coupons_bp.route('/<coupon_id>/toggle', methods=['PUT'])
@admin_required
def toggle_coupon(current_user, coupon_id):
    try:
        coupon = coupons_collection.find_one({'_id': ObjectId(coupon_id)})
    except:
        return jsonify({'error': 'Invalid coupon ID'}), 400

    if not coupon:
        return jsonify({'error': 'Coupon not found'}), 404

    new_status = not coupon.get('is_active', True)
    coupons_collection.update_one(
        {'_id': ObjectId(coupon_id)},
        {'$set': {'is_active': new_status, 'updated_at': datetime.now(timezone.utc)}}
    )

    return jsonify({
        'message': f"Coupon {'bật' if new_status else 'tắt'} thành công",
        'is_active': new_status
    }), 200
