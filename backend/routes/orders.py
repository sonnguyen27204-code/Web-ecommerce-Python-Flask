from bson import ObjectId
from bson.errors import InvalidId
from datetime import datetime, timezone
from flask import Blueprint, request, jsonify
from database import orders_collection, products_collection
from utils.auth import token_required
from utils.helpers import to_object_id
from utils.logger import get_logger

logger = get_logger(__name__)

orders_bp = Blueprint('orders', __name__)

def serialize_order(order):
    order['_id'] = str(order['_id'])
    if 'user_id' in order and isinstance(order['user_id'], ObjectId):
        order['user_id'] = str(order['user_id'])
    return order

@orders_bp.route('', methods=['GET'])
@token_required
def get_orders(current_user):
    try:
        page = int(request.args.get('page', 1))
        limit = int(request.args.get('limit', 10))
        status = request.args.get('status')
        
        skip = (page - 1) * limit
        
        query = {'user_id': current_user['_id']}
        if status:
            query['status'] = status
        
        orders = list(orders_collection.find(query).sort('created_at', -1).skip(skip).limit(limit))
        total = orders_collection.count_documents(query)
        
        return jsonify({
            'orders': [serialize_order(o) for o in orders],
            'total': total,
            'page': page,
            'limit': limit,
            'pages': (total + limit - 1) // limit if total > 0 else 0
        }), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@orders_bp.route('/<order_id>', methods=['GET'])
@token_required
def get_order(current_user, order_id):
    try:
        order = orders_collection.find_one({
            '_id': ObjectId(order_id),
            'user_id': current_user['_id']
        })
        
        if not order:
            return jsonify({'error': 'Order not found'}), 404
        
        return jsonify({'order': serialize_order(order)}), 200
    except (InvalidId, TypeError):
        return jsonify({'error': 'Invalid order ID'}), 400

@orders_bp.route('', methods=['POST'])
@token_required
def create_order(current_user):
    try:
        data = request.get_json()

        if not data:
            return jsonify({'error': 'No data provided'}), 400

        required_fields = ['items', 'total', 'shipping_info']
        for field in required_fields:
            if field not in data:
                return jsonify({'error': f'Missing field: {field}'}), 400

        items = data['items']
        if not items or len(items) == 0:
            return jsonify({'error': 'Order must have at least one item'}), 400

        # --- STOCK VALIDATION: gom tất cả product_id và query 1 lần ---
        stock_errors = []
        product_ids = []
        item_by_pid = {}

        for item in items:
            pid = item.get('product_id')
            if not pid:
                stock_errors.append({'item': item.get('name', 'Unknown'), 'error': 'Thiếu product_id'})
                continue

            oid = to_object_id(pid)
            if not oid:
                stock_errors.append({'item': item.get('name', 'Unknown'), 'error': 'product_id không hợp lệ'})
                continue

            product_ids.append(oid)
            item_by_pid[str(oid)] = item

        # Một query duy nhất thay vì N+1
        products_by_id = {}
        if product_ids:
            for p in products_collection.find({'_id': {'$in': product_ids}}):
                products_by_id[str(p['_id'])] = p

        # Validate stock
        requested_by_pid = {}
        for item in items:
            pid = item.get('product_id')
            oid = to_object_id(pid)
            if not oid:
                continue
            requested_by_pid[str(oid)] = requested_by_pid.get(str(oid), 0) + int(item.get('quantity', 1))

        for pid_str, requested_qty in requested_by_pid.items():
            product = products_by_id.get(pid_str)
            if not product:
                stock_errors.append({'item': pid_str, 'error': 'Sản phẩm không tồn tại'})
                continue
            current_stock = product.get('stock', 0)
            if current_stock < requested_qty:
                stock_errors.append({
                    'item': product.get('name', pid_str),
                    'requested': requested_qty,
                    'available': current_stock,
                    'error': f'Chỉ còn {current_stock} sản phẩm trong kho'
                })

        if stock_errors:
            return jsonify({
                'error': 'Một số sản phẩm không đủ stock',
                'stock_errors': stock_errors
            }), 409

        # --- ATOMIC STOCK DECREMENT ---
        for pid_str, requested_qty in requested_by_pid.items():
            result = products_collection.update_one(
                {'_id': ObjectId(pid_str), 'stock': {'$gte': requested_qty}},
                {'$inc': {'stock': -requested_qty}}
            )

            if result.modified_count == 0:
                # Rollback: trả lại stock cho các item đã trừ trước đó
                for prev_pid, prev_qty in requested_by_pid.items():
                    if prev_pid == pid_str:
                        break
                    products_collection.update_one(
                        {'_id': ObjectId(prev_pid)},
                        {'$inc': {'stock': prev_qty}}
                    )
                return jsonify({
                    'error': 'Stock đã thay đổi, vui lòng kiểm tra lại giỏ hàng',
                    'product_id': pid_str
                }), 409

        # --- CREATE ORDER ---
        order = {
            'user_id': current_user['_id'],
            'items': data['items'],
            'subtotal': data.get('subtotal', 0),
            'shipping': data.get('shipping', 0),
            'discount': data.get('discount', 0),
            'total': data['total'],
            'coupon_code': data.get('coupon_code'),
            'shipping_info': data['shipping_info'],
            'payment_method': data.get('payment_method', 'cod'),
            'status': 'pending',
            'created_at': datetime.now(timezone.utc),
            'updated_at': datetime.now(timezone.utc)
        }

        result = orders_collection.insert_one(order)
        order['_id'] = result.inserted_id
        logger.info(f"Order created: {order['_id']} by user {current_user['_id']}, total={order['total']}")

        return jsonify({
            'message': 'Order created successfully',
            'order': serialize_order(order)
        }), 201
    except Exception as e:
        logger.exception(f"create_order failed: {e}")
        return jsonify({'error': 'Internal server error'}), 500

@orders_bp.route('/<order_id>/status', methods=['PUT'])
@token_required
def update_order_status(current_user, order_id):
    try:
        data = request.get_json()
        new_status = data.get('status')

        valid_statuses = ['pending', 'confirmed', 'processing', 'shipping', 'delivered', 'cancelled']
        if new_status not in valid_statuses:
            return jsonify({'error': 'Invalid status'}), 400

        # Lấy order hiện tại
        order = orders_collection.find_one({'_id': ObjectId(order_id)})
        if not order:
            return jsonify({'error': 'Order not found'}), 404

        # Chỉ user sở hữu đơn mới được hủy
        order_user_id = str(order.get('user_id'))
        current_user_id = str(current_user['_id'])
        if order_user_id != current_user_id:
            return jsonify({'error': 'Unauthorized'}), 403

        # Nếu hủy đơn → hoàn stock
        if new_status == 'cancelled' and order.get('status') != 'cancelled':
            product_oids = []
            restore_map = {}
            for item in order.get('items', []):
                pid = item.get('product_id')
                qty = int(item.get('quantity', 1))
                oid = to_object_id(pid)
                if oid and qty > 0:
                    restore_map[str(oid)] = restore_map.get(str(oid), 0) + qty
                    product_oids.append(oid)
            # Single query thay vì N update
            for oid_str, qty in restore_map.items():
                try:
                    products_collection.update_one(
                        {'_id': ObjectId(oid_str)},
                        {'$inc': {'stock': qty}}
                    )
                except Exception as e:
                    logger.warning(f"Stock restore failed for {oid_str}: {e}")

        result = orders_collection.update_one(
            {'_id': ObjectId(order_id)},
            {'$set': {'status': new_status, 'updated_at': datetime.now(timezone.utc)}}
        )

        if result.modified_count == 0:
            return jsonify({'error': 'Order not found or status unchanged'}), 404

        logger.info(f"Order {order_id} status: {order.get('status')} -> {new_status}")
        return jsonify({'message': 'Order status updated'}), 200
    except (InvalidId, TypeError):
        return jsonify({'error': 'Invalid order ID'}), 400
    except Exception as e:
        logger.exception(f"update_order_status failed: {e}")
        return jsonify({'error': 'Internal server error'}), 500

@orders_bp.route('/my-orders', methods=['GET'])
@token_required
def get_my_orders(current_user):
    """Alias cho /orders - lấy đơn của user hiện tại."""
    return get_orders(current_user)


@orders_bp.route('/<order_id>/payment', methods=['PUT'])
@token_required
def update_payment(current_user, order_id):
    """Cập nhật trạng thái thanh toán của đơn."""
    try:
        data = request.get_json()
        payment_status = data.get('payment_status')
        if payment_status not in ('pending', 'paid', 'failed', 'refunded'):
            return jsonify({'error': 'payment_status không hợp lệ'}), 400

        order = orders_collection.find_one({'_id': ObjectId(order_id)})
        if not order:
            return jsonify({'error': 'Order not found'}), 404
        if str(order.get('user_id')) != str(current_user['_id']):
            return jsonify({'error': 'Unauthorized'}), 403

        orders_collection.update_one(
            {'_id': ObjectId(order_id)},
            {'$set': {
                'payment_status': payment_status,
                'paid_at': datetime.now(timezone.utc) if payment_status == 'paid' else None,
                'updated_at': datetime.now(timezone.utc)
            }}
        )
        return jsonify({'message': 'Cập nhật thanh toán thành công'}), 200
    except (InvalidId, TypeError):
        return jsonify({'error': 'Invalid order ID'}), 400
    except Exception as e:
        logger.exception(f"update_payment failed: {e}")
        return jsonify({'error': 'Internal server error'}), 500


@orders_bp.route('/<order_id>/cancel', methods=['PUT'])
@token_required
def cancel_order(current_user, order_id):
    """User tự hủy đơn (chỉ khi đơn còn pending/confirmed)."""
    try:
        order = orders_collection.find_one({'_id': ObjectId(order_id)})
        if not order:
            return jsonify({'error': 'Order not found'}), 404
        if str(order.get('user_id')) != str(current_user['_id']):
            return jsonify({'error': 'Unauthorized'}), 403
        if order.get('status') in ('shipping', 'delivered', 'cancelled'):
            return jsonify({'error': f'Không thể hủy đơn ở trạng thái {order.get("status")}'}), 400

        # Hoàn stock - gộp query
        restore_map = {}
        for item in order.get('items', []):
            pid = item.get('product_id')
            qty = int(item.get('quantity', 1))
            oid = to_object_id(pid)
            if oid and qty > 0:
                restore_map[str(oid)] = restore_map.get(str(oid), 0) + qty

        for oid_str, qty in restore_map.items():
            try:
                products_collection.update_one(
                    {'_id': ObjectId(oid_str)},
                    {'$inc': {'stock': qty}}
                )
            except Exception as e:
                logger.warning(f"Stock restore failed for {oid_str}: {e}")

        orders_collection.update_one(
            {'_id': ObjectId(order_id)},
            {'$set': {
                'status': 'cancelled',
                'cancelled_at': datetime.now(timezone.utc),
                'updated_at': datetime.now(timezone.utc)
            }}
        )
        logger.info(f"Order {order_id} cancelled by user {current_user['_id']}")
        return jsonify({'message': 'Hủy đơn thành công'}), 200
    except (InvalidId, TypeError):
        return jsonify({'error': 'Invalid order ID'}), 400


@orders_bp.route('/revenue', methods=['GET'])
@token_required
def get_user_revenue(current_user):
    """Tổng doanh thu (chỉ admin). Dùng aggregate 1 query thay vì load all."""
    if current_user.get('role') != 'admin':
        return jsonify({'error': 'Admin only'}), 403

    pipeline = [
        {'$match': {'status': {'$nin': ['cancelled', 'pending']}}},
        {'$group': {
            '_id': None,
            'total_revenue': {'$sum': '$total'},
            'order_count': {'$sum': 1}
        }}
    ]
    result = list(orders_collection.aggregate(pipeline))
    if result:
        return jsonify({
            'total_revenue': float(result[0].get('total_revenue', 0)),
            'order_count': result[0].get('order_count', 0)
        }), 200
    return jsonify({'total_revenue': 0, 'order_count': 0}), 200


@orders_bp.route('/stats', methods=['GET'])
@token_required
def get_order_stats(current_user):
    try:
        uid = current_user['_id']
        # 1 aggregate query thay vì 4 count queries
        pipeline = [
            {'$match': {'user_id': uid}},
            {'$group': {
                '_id': '$status',
                'count': {'$sum': 1}
            }}
        ]
        buckets = {b['_id']: b['count'] for b in orders_collection.aggregate(pipeline)}
        total = sum(buckets.values())
        pending = buckets.get('pending', 0)
        processing = sum(buckets.get(s, 0) for s in ['confirmed', 'processing', 'shipping'])
        delivered = buckets.get('delivered', 0)

        return jsonify({
            'total': total,
            'pending': pending,
            'processing': processing,
            'delivered': delivered
        }), 200
    except Exception as e:
        logger.exception(f"get_order_stats failed: {e}")
        return jsonify({'error': 'Internal server error'}), 500
