from flask import Blueprint, request, jsonify
from bson import ObjectId
from bson.errors import InvalidId
from datetime import datetime, timezone
from database import carts_collection, products_collection
from utils.auth import token_required

cart_bp = Blueprint('cart', __name__)


def _same_product_id(a, b):
    """So sánh product_id an toàn: chấp nhận cả string và ObjectId."""
    if a is None or b is None:
        return False
    if a == b:
        return True
    # Thử convert sang string
    return str(a) == str(b)


def serialize_cart(cart):
    """Serialize cart document for JSON response"""
    cart['_id'] = str(cart['_id'])
    if 'user_id' in cart and isinstance(cart['user_id'], ObjectId):
        cart['user_id'] = str(cart['user_id'])
    for item in cart.get('items', []):
        if 'product_id' in item and isinstance(item['product_id'], ObjectId):
            item['product_id'] = str(item['product_id'])
    return cart


def get_cart_by_user(user_id):
    """Get cart document for a user"""
    return carts_collection.find_one({'user_id': ObjectId(user_id)})


def create_empty_cart(user_id):
    """Create empty cart for user"""
    now = datetime.now(timezone.utc)
    cart = {
        'user_id': ObjectId(user_id),
        'items': [],
        'created_at': now,
        'updated_at': now,
    }
    carts_collection.insert_one(cart)
    return cart


# GET /api/cart - Lấy giỏ hàng của user
@cart_bp.route('', methods=['GET'])
@token_required
def get_cart(current_user):
    user_id = str(current_user['_id'])
    cart = get_cart_by_user(user_id)

    if not cart:
        cart = create_empty_cart(user_id)

    return jsonify({
        'cart': serialize_cart(cart),
        'item_count': len(cart.get('items', [])),
        'total': sum(item.get('price', 0) * item.get('quantity', 1) for item in cart.get('items', []))
    }), 200


# POST /api/cart/add - Thêm sản phẩm vào giỏ
@cart_bp.route('/add', methods=['POST'])
@token_required
def add_to_cart(current_user):
    data = request.get_json()
    product_id = data.get('product_id')
    quantity = int(data.get('quantity', 1))

    if not product_id:
        return jsonify({'error': 'Thiếu product_id'}), 400

    if quantity < 1:
        return jsonify({'error': 'Số lượng phải lớn hơn 0'}), 400

    try:
        product_oid = ObjectId(product_id)
    except Exception:
        return jsonify({'error': 'product_id không hợp lệ'}), 400

    product = products_collection.find_one({'_id': product_oid})
    if not product:
        return jsonify({'error': 'Sản phẩm không tồn tại'}), 404

    if product.get('stock', 0) < quantity:
        return jsonify({'error': 'Số lượng vượt quá tồn kho'}), 400

    user_id = str(current_user['_id'])
    now = datetime.now(timezone.utc)

    cart = get_cart_by_user(user_id)

    if not cart:
        cart = create_empty_cart(user_id)

    # Kiểm tra sản phẩm đã có trong giỏ chưa
    existing_item = None
    for i, item in enumerate(cart['items']):
        if _same_product_id(item.get('product_id'), product_id):
            existing_item = i
            break

    if existing_item is not None:
        # Tăng số lượng
        new_qty = cart['items'][existing_item]['quantity'] + quantity
        if product.get('stock', 0) < new_qty:
            return jsonify({'error': 'Số lượng vượt quá tồn kho'}), 400
        carts_collection.update_one(
            {'_id': cart['_id'], f'items.{existing_item}.product_id': product_id},
            {
                '$set': {
                    f'items.{existing_item}.quantity': new_qty,
                    'updated_at': now
                }
            }
        )
        message = 'Đã cập nhật số lượng sản phẩm trong giỏ hàng'
    else:
        # Thêm mới
        new_item = {
            'product_id': product_id,
            'name': product.get('name', ''),
            'slug': product.get('slug', ''),
            'price': product.get('price', 0),
            'original_price': product.get('original_price', 0),
            'quantity': quantity,
            'image': product.get('images', [''])[0] if product.get('images') else '',
            'category_name': product.get('category_name', ''),
            'stock': product.get('stock', 0),
            'added_at': now.isoformat(),
        }
        carts_collection.update_one(
            {'_id': cart['_id']},
            {
                '$push': {'items': new_item},
                '$set': {'updated_at': now}
            }
        )
        message = 'Đã thêm sản phẩm vào giỏ hàng'

    # Trả về cart mới
    updated_cart = get_cart_by_user(user_id)
    item_count = len(updated_cart.get('items', []))
    total = sum(item.get('price', 0) * item.get('quantity', 1) for item in updated_cart.get('items', []))

    return jsonify({
        'message': message,
        'cart': serialize_cart(updated_cart),
        'item_count': item_count,
        'total': total
    }), 200


# PUT /api/cart/update - Cập nhật số lượng sản phẩm
@cart_bp.route('/update', methods=['PUT'])
@token_required
def update_cart_item(current_user):
    data = request.get_json()
    product_id = data.get('product_id')
    quantity = int(data.get('quantity', 1))

    if not product_id:
        return jsonify({'error': 'Thiếu product_id'}), 400

    if quantity < 1:
        return jsonify({'error': 'Số lượng phải lớn hơn 0'}), 400

    user_id = str(current_user['_id'])
    cart = get_cart_by_user(user_id)

    if not cart:
        return jsonify({'error': 'Giỏ hàng trống'}), 404

    # Tìm sản phẩm trong giỏ
    item_index = None
    for i, item in enumerate(cart['items']):
        if _same_product_id(item.get('product_id'), product_id):
            item_index = i
            break

    if item_index is None:
        return jsonify({'error': 'Sản phẩm không có trong giỏ hàng'}), 404

    # Kiểm tra tồn kho
    try:
        product_oid = ObjectId(product_id)
    except Exception:
        return jsonify({'error': 'product_id không hợp lệ'}), 400

    product = products_collection.find_one({'_id': product_oid})
    if product and product.get('stock', 0) < quantity:
        return jsonify({'error': 'Số lượng vượt quá tồn kho'}), 400

    now = datetime.now(timezone.utc)
    carts_collection.update_one(
        {'_id': cart['_id'], f'items.{item_index}.product_id': product_id},
        {
            '$set': {
                f'items.{item_index}.quantity': quantity,
                'updated_at': now
            }
        }
    )

    updated_cart = get_cart_by_user(user_id)
    item_count = len(updated_cart.get('items', []))
    total = sum(item.get('price', 0) * item.get('quantity', 1) for item in updated_cart.get('items', []))

    return jsonify({
        'message': 'Đã cập nhật số lượng',
        'cart': serialize_cart(updated_cart),
        'item_count': item_count,
        'total': total
    }), 200


# DELETE /api/cart/remove/<product_id> - Xóa 1 sản phẩm khỏi giỏ
@cart_bp.route('/remove/<product_id>', methods=['DELETE'])
@token_required
def remove_from_cart(current_user, product_id):
    user_id = str(current_user['_id'])
    cart = get_cart_by_user(user_id)

    if not cart:
        return jsonify({'error': 'Giỏ hàng trống'}), 404

    # Kiểm tra sản phẩm có trong giỏ không
    found = False
    for item in cart['items']:
        if _same_product_id(item.get('product_id'), product_id):
            found = True
            break

    if not found:
        return jsonify({'error': 'Sản phẩm không có trong giỏ hàng'}), 404

    now = datetime.now(timezone.utc)
    carts_collection.update_one(
        {'_id': cart['_id']},
        {
            '$pull': {'items': {'product_id': product_id}},
            '$set': {'updated_at': now}
        }
    )

    updated_cart = get_cart_by_user(user_id)
    item_count = len(updated_cart.get('items', []))
    total = sum(item.get('price', 0) * item.get('quantity', 1) for item in updated_cart.get('items', []))

    return jsonify({
        'message': 'Đã xóa sản phẩm khỏi giỏ hàng',
        'cart': serialize_cart(updated_cart),
        'item_count': item_count,
        'total': total
    }), 200


# DELETE /api/cart/clear - Xóa toàn bộ giỏ hàng
@cart_bp.route('/clear', methods=['DELETE'])
@token_required
def clear_cart(current_user):
    user_id = str(current_user['_id'])
    cart = get_cart_by_user(user_id)

    if not cart:
        return jsonify({'message': 'Giỏ hàng đã trống'}), 200

    carts_collection.delete_one({'_id': cart['_id']})

    return jsonify({
        'message': 'Đã xóa toàn bộ giỏ hàng',
        'cart': None,
        'item_count': 0,
        'total': 0
    }), 200
