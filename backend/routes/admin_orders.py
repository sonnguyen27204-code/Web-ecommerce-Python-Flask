from bson import ObjectId
from datetime import datetime, timezone
from flask import Blueprint, request, jsonify
from database import orders_collection, users_collection, products_collection
from utils.auth import token_required, admin_required

admin_orders_bp = Blueprint('admin_orders', __name__)

def serialize_order(order, user_info=None):
    order['_id'] = str(order['_id'])
    if 'user_id' in order and isinstance(order['user_id'], ObjectId):
        order['user_id'] = str(order['user_id'])
        # Thêm thông tin user
        if user_info:
            order['user_name'] = user_info.get('full_name', user_info.get('username', ''))
            order['user_email'] = user_info.get('email', '')
    elif 'user_id' in order:
        # Try to find user
        try:
            user = users_collection.find_one({'_id': ObjectId(order['user_id'])})
            if user:
                order['user_name'] = user.get('full_name', user.get('username', ''))
                order['user_email'] = user.get('email', '')
        except:
            pass
    return order

@admin_orders_bp.route('/orders', methods=['GET'])
@admin_required
def get_all_orders(current_user):
    try:
        page = int(request.args.get('page', 1))
        limit = int(request.args.get('limit', 20))
        status = request.args.get('status')
        
        skip = (page - 1) * limit
        
        query = {}
        if status:
            query['status'] = status
        
        orders = list(orders_collection.find(query).sort('created_at', -1).skip(skip).limit(limit))
        total = orders_collection.count_documents(query)
        
        # Lấy thông tin user cho mỗi order
        enriched_orders = []
        for order in orders:
            user_id = order.get('user_id')
            user_info = None
            if user_id:
                try:
                    if isinstance(user_id, str):
                        user_info = users_collection.find_one({'_id': ObjectId(user_id)})
                    else:
                        user_info = users_collection.find_one({'_id': user_id})
                except:
                    pass
            enriched_orders.append(serialize_order(order, user_info))
        
        return jsonify({
            'orders': enriched_orders,
            'total': total,
            'page': page,
            'limit': limit,
            'pages': (total + limit - 1) // limit if total > 0 else 0
        }), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@admin_orders_bp.route('/orders/<order_id>', methods=['GET'])
@admin_required
def get_order(current_user, order_id):
    try:
        order = orders_collection.find_one({'_id': ObjectId(order_id)})
        
        if not order:
            return jsonify({'error': 'Order not found'}), 404
        
        return jsonify({'order': serialize_order(order)}), 200
    except:
        return jsonify({'error': 'Invalid order ID'}), 400

@admin_orders_bp.route('/orders/<order_id>/status', methods=['PUT'])
@admin_required
def update_order_status(current_user, order_id):
    try:
        data = request.get_json()
        new_status = data.get('status')

        valid_statuses = ['pending', 'confirmed', 'processing', 'shipping', 'delivered', 'cancelled']
        if new_status not in valid_statuses:
            return jsonify({'error': 'Invalid status'}), 400

        order = orders_collection.find_one({'_id': ObjectId(order_id)})
        if not order:
            return jsonify({'error': 'Order not found'}), 404

        old_status = order.get('status')
        stock_reserved = order.get('stock_reserved', False)

        # Trạng thái hoàn thành: confirmed, processing, shipping, delivered
        completion_statuses = {'confirmed', 'processing', 'shipping', 'delivered'}
        is_first_completion = (
            new_status in completion_statuses and
            old_status not in completion_statuses and
            not stock_reserved
        )
        is_cancelling_from_active = (
            new_status == 'cancelled' and
            old_status not in ('cancelled', 'delivered')
        )

        # Trừ stock khi admin chuyển sang trạng thái hoàn thành (chỉ chạy 1 lần)
        if is_first_completion:
            for item in order.get('items', []):
                product_id = item.get('product_id')
                qty = int(item.get('quantity', 1))
                if product_id and qty > 0:
                    try:
                        products_collection.update_one(
                            {'_id': ObjectId(product_id)},
                            {'$inc': {'stock': -qty}}
                        )
                    except Exception as e:
                        print(f"Stock deduction error for product {product_id}: {e}")

        # Hoàn stock khi hủy đơn đang active (chưa delivered)
        elif is_cancelling_from_active:
            for item in order.get('items', []):
                product_id = item.get('product_id')
                qty = int(item.get('quantity', 1))
                if product_id and qty > 0:
                    try:
                        products_collection.update_one(
                            {'_id': ObjectId(product_id)},
                            {'$inc': {'stock': qty}}
                        )
                    except Exception as e:
                        print(f"Stock restore error for product {product_id}: {e}")

        # Cập nhật trạng thái đơn và cờ stock_reserved
        new_stock_flag = True if is_first_completion else stock_reserved

        result = orders_collection.update_one(
            {'_id': ObjectId(order_id)},
            {
                '$set': {
                    'status': new_status,
                    'updated_at': datetime.now(timezone.utc),
                    'stock_reserved': new_stock_flag
                }
            }
        )

        if result.matched_count == 0:
            return jsonify({'error': 'Order not found'}), 404

        return jsonify({'message': 'Order status updated successfully'}), 200
    except:
        return jsonify({'error': 'Invalid order ID'}), 400

@admin_orders_bp.route('/orders/stats', methods=['GET'])
@admin_required
def get_order_stats(current_user):
    try:
        total = orders_collection.count_documents({})
        pending = orders_collection.count_documents({'status': 'pending'})
        confirmed = orders_collection.count_documents({'status': 'confirmed'})
        processing = orders_collection.count_documents({'status': 'processing'})
        shipping = orders_collection.count_documents({'status': 'shipping'})
        delivered = orders_collection.count_documents({'status': 'delivered'})
        cancelled = orders_collection.count_documents({'status': 'cancelled'})
        
        return jsonify({
            'total': total,
            'pending': pending,
            'confirmed': confirmed,
            'processing': processing,
            'shipping': shipping,
            'delivered': delivered,
            'cancelled': cancelled
        }), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500


# ============================================================
# STOCK MANAGEMENT
# ============================================================

@admin_orders_bp.route('/stock', methods=['GET'])
@admin_required
def get_all_stock(current_user):
    """Lấy tất cả sản phẩm kèm stock, sắp xếp theo stock thấp trước"""
    try:
        low_stock_threshold = int(request.args.get('threshold', 10))
        page = int(request.args.get('page', 1))
        limit = int(request.args.get('limit', 50))
        skip = (page - 1) * limit

        products = list(products_collection.find(
            {}, {'name': 1, 'stock': 1, 'price': 1, 'category_name': 1, 'images': 1}
        ).sort('stock', 1).skip(skip).limit(limit))

        total = products_collection.count_documents({})
        low_stock_count = products_collection.count_documents({'stock': {'$lte': low_stock_threshold}})
        out_of_stock_count = products_collection.count_documents({'stock': {'$lte': 0}})

        serialized = []
        for p in products:
            serialized.append({
                '_id': str(p['_id']),
                'name': p.get('name', ''),
                'stock': p.get('stock', 0),
                'price': p.get('price', 0),
                'category_name': p.get('category_name', ''),
                'image': p['images'][0] if p.get('images') else '',
            })

        return jsonify({
            'products': serialized,
            'total': total,
            'low_stock_count': low_stock_count,
            'out_of_stock_count': out_of_stock_count,
            'page': page,
            'limit': limit,
            'pages': (total + limit - 1) // limit
        }), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@admin_orders_bp.route('/stock/<product_id>', methods=['PUT'])
@admin_required
def update_stock(current_user, product_id):
    """Cập nhật stock của 1 sản phẩm (đặt giá trị tuyệt đối)"""
    try:
        data = request.get_json()
        new_stock = int(data.get('stock', 0))

        if new_stock < 0:
            return jsonify({'error': 'Stock không thể âm'}), 400

        result = products_collection.update_one(
            {'_id': ObjectId(product_id)},
            {'$set': {'stock': new_stock, 'updated_at': datetime.now(timezone.utc)}}
        )

        if result.matched_count == 0:
            return jsonify({'error': 'Sản phẩm không tồn tại'}), 404

        product = products_collection.find_one({'_id': ObjectId(product_id)})
        return jsonify({
            'message': 'Cập nhật stock thành công',
            'product': {
                '_id': str(product['_id']),
                'name': product.get('name'),
                'stock': product.get('stock', 0)
            }
        }), 200
    except:
        return jsonify({'error': 'Invalid product ID'}), 400


@admin_orders_bp.route('/stock/<product_id>/adjust', methods=['PUT'])
@admin_required
def adjust_stock(current_user, product_id):
    """Điều chỉnh stock tương đối (+/- số lượng)"""
    try:
        data = request.get_json()
        adjustment = int(data.get('adjustment', 0))
        reason = data.get('reason', 'Manual adjustment')

        product = products_collection.find_one({'_id': ObjectId(product_id)})
        if not product:
            return jsonify({'error': 'Sản phẩm không tồn tại'}), 404

        new_stock = max(0, product.get('stock', 0) + adjustment)

        products_collection.update_one(
            {'_id': ObjectId(product_id)},
            {'$set': {'stock': new_stock, 'updated_at': datetime.now(timezone.utc)}}
        )

        return jsonify({
            'message': f'Điều chỉnh stock: {adjustment:+d} (trước: {product.get("stock", 0)}, sau: {new_stock})',
            'adjustment': adjustment,
            'previous_stock': product.get('stock', 0),
            'new_stock': new_stock,
            'reason': reason
        }), 200
    except:
        return jsonify({'error': 'Invalid product ID'}), 400


@admin_orders_bp.route('/stock/bulk-update', methods=['PUT'])
@admin_required
def bulk_update_stock(current_user):
    """Cập nhật stock nhiều sản phẩm cùng lúc"""
    try:
        data = request.get_json()
        updates = data.get('updates', [])

        if not updates or not isinstance(updates, list):
            return jsonify({'error': 'updates phải là mảng [{product_id, stock}]'}), 400

        results = []
        for item in updates:
            product_id = item.get('product_id')
            new_stock = max(0, int(item.get('stock', 0)))

            if not product_id:
                results.append({'error': 'Thiếu product_id', 'item': item})
                continue

            try:
                result = products_collection.update_one(
                    {'_id': ObjectId(product_id)},
                    {'$set': {'stock': new_stock, 'updated_at': datetime.now(timezone.utc)}}
                )
                results.append({
                    'product_id': product_id,
                    'new_stock': new_stock,
                    'success': result.matched_count > 0
                })
            except:
                results.append({'product_id': product_id, 'error': 'Invalid ID', 'success': False})

        return jsonify({
            'message': f'Đã xử lý {len(results)} sản phẩm',
            'results': results
        }), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500
