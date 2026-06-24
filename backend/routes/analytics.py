from bson import ObjectId
from datetime import datetime, timezone, timedelta
from flask import Blueprint, request, jsonify
from database import (
    orders_collection, products_collection, users_collection,
    reviews_collection
)
from utils.auth import admin_required

analytics_bp = Blueprint('analytics', __name__)


def serialize_order(order):
    order['_id'] = str(order['_id'])
    if 'user_id' in order and isinstance(order['user_id'], ObjectId):
        order['user_id'] = str(order['user_id'])
    return order


def parse_date_param(param_name, default=None):
    """Parse ISO date string từ query string, trả về datetime UTC."""
    val = request.args.get(param_name)
    if not val:
        return default
    try:
        return datetime.fromisoformat(val.replace('Z', '+00:00'))
    except (ValueError, AttributeError):
        return default


def get_date_range():
    """Lấy from/to từ query string, default = 30 ngày gần nhất."""
    now = datetime.now(timezone.utc)
    default_to = now.replace(hour=23, minute=59, second=59, microsecond=0)
    default_from = (now - timedelta(days=30)).replace(hour=0, minute=0, second=0, microsecond=0)
    from_date = parse_date_param('from', default_from)
    to_date = parse_date_param('to', default_to)
    if from_date and from_date.tzinfo is None:
        from_date = from_date.replace(tzinfo=timezone.utc)
    if to_date and to_date.tzinfo is None:
        to_date = to_date.replace(tzinfo=timezone.utc)
    return from_date, to_date


# ============================================================
# DASHBOARD OVERVIEW (Tổng quan)
# ============================================================

@analytics_bp.route('/dashboard', methods=['GET'])
@admin_required
def get_dashboard_stats(current_user):
    now = datetime.now(timezone.utc)
    today_start = now.replace(hour=0, minute=0, second=0, microsecond=0)
    week_start = today_start - timedelta(days=today_start.weekday())
    month_start = today_start.replace(day=1)

    total_users = users_collection.count_documents({})
    new_users_today = users_collection.count_documents({'created_at': {'$gte': today_start}})
    new_users_week = users_collection.count_documents({'created_at': {'$gte': week_start}})
    new_users_month = users_collection.count_documents({'created_at': {'$gte': month_start}})

    total_products = products_collection.count_documents({})
    out_of_stock = products_collection.count_documents({'stock': {'$lte': 0}})
    low_stock = products_collection.count_documents({'stock': {'$gt': 0, '$lte': 10}})

    total_orders = orders_collection.count_documents({})
    orders_today = orders_collection.count_documents({'created_at': {'$gte': today_start}})
    orders_pending = orders_collection.count_documents({'status': 'pending'})
    orders_confirmed = orders_collection.count_documents({'status': 'confirmed'})
    orders_shipping = orders_collection.count_documents({'status': 'shipping'})
    orders_delivered = orders_collection.count_documents({'status': 'delivered'})
    orders_cancelled = orders_collection.count_documents({'status': 'cancelled'})

    pipeline_monthly = [
        {'$match': {'status': {'$nin': ['cancelled', 'pending']}, 'created_at': {'$gte': month_start}}},
        {'$group': {'_id': None, 'total': {'$sum': '$total'}, 'count': {'$sum': 1}}}
    ]
    monthly_result = list(orders_collection.aggregate(pipeline_monthly))
    revenue_month = monthly_result[0]['total'] if monthly_result else 0
    orders_month = monthly_result[0]['count'] if monthly_result else 0

    pipeline_all = [
        {'$match': {'status': {'$nin': ['cancelled', 'pending']}}},
        {'$group': {'_id': None, 'total': {'$sum': '$total'}}}
    ]
    revenue_total = list(orders_collection.aggregate(pipeline_all))
    total_revenue = revenue_total[0]['total'] if revenue_total else 0

    pipeline_today = [
        {'$match': {'status': {'$nin': ['cancelled', 'pending']}, 'created_at': {'$gte': today_start}}},
        {'$group': {'_id': None, 'total': {'$sum': '$total'}}}
    ]
    today_rev = list(orders_collection.aggregate(pipeline_today))
    revenue_today = today_rev[0]['total'] if today_rev else 0

    return jsonify({
        'users': {
            'total': total_users,
            'new_today': new_users_today,
            'new_week': new_users_week,
            'new_month': new_users_month
        },
        'products': {
            'total': total_products,
            'out_of_stock': out_of_stock,
            'low_stock': low_stock
        },
        'orders': {
            'total': total_orders,
            'today': orders_today,
            'pending': orders_pending,
            'confirmed': orders_confirmed,
            'shipping': orders_shipping,
            'delivered': orders_delivered,
            'cancelled': orders_cancelled
        },
        'revenue': {
            'total': total_revenue,
            'today': revenue_today,
            'month': revenue_month,
            'orders_month': orders_month
        }
    }), 200


# ============================================================
# TOP PRODUCTS (Sản phẩm bán chạy)
# ============================================================

@analytics_bp.route('/top-products', methods=['GET'])
@admin_required
def get_top_products(current_user):
    days = int(request.args.get('days', 30))
    limit = int(request.args.get('limit', 10))
    start_date = datetime.now(timezone.utc) - timedelta(days=days)

    pipeline = [
        {'$match': {
            'status': {'$nin': ['cancelled', 'pending']},
            'created_at': {'$gte': start_date}
        }},
        {'$unwind': '$items'},
        {'$group': {
            '_id': '$items.product_id',
            'name': {'$first': '$items.name'},
            'total_quantity': {'$sum': '$items.quantity'},
            'total_revenue': {'$sum': {'$multiply': ['$items.price', '$items.quantity']}}
        }},
        {'$sort': {'total_quantity': -1}},
        {'$limit': limit}
    ]

    top_products = list(orders_collection.aggregate(pipeline))

    result = []
    for p in top_products:
        product_id = p['_id']
        product_info = None
        try:
            product_info = products_collection.find_one({'_id': ObjectId(product_id)})
        except Exception:
            pass

        result.append({
            'product_id': str(product_id),
            'name': p['name'],
            'total_quantity': p['total_quantity'],
            'total_revenue': p['total_revenue'],
            'image': product_info['images'][0] if product_info and product_info.get('images') else ''
        })

    return jsonify({'top_products': result}), 200


# ============================================================
# REVENUE - General (Tổng quan doanh thu theo period)
# ============================================================

@analytics_bp.route('/revenue', methods=['GET'])
@admin_required
def get_revenue_report(current_user):
    period = request.args.get('period', 'month')
    now = datetime.now(timezone.utc)

    if period == 'day':
        start_date = now - timedelta(days=30)
        group_id = {'$dateToString': {'format': '%Y-%m-%d', 'date': '$created_at'}}
    elif period == 'week':
        start_date = now - timedelta(weeks=12)
        group_id = {
            'year': {'$isoWeekYear': '$created_at'},
            'week': {'$isoWeek': '$created_at'}
        }
    else:
        start_date = now - timedelta(days=365)
        group_id = {'year': {'$year': '$created_at'}, 'month': {'$month': '$created_at'}}

    pipeline = [
        {'$match': {
            'status': {'$nin': ['cancelled', 'pending']},
            'created_at': {'$gte': start_date}
        }},
        {'$group': {
            '_id': group_id,
            'revenue': {'$sum': '$total'},
            'orders': {'$sum': 1},
            'items_sold': {'$sum': {'$size': {'$ifNull': ['$items', []]}}}
        }},
        {'$sort': {'_id': 1}}
    ]

    data = list(orders_collection.aggregate(pipeline))

    return jsonify({
        'period': period,
        'data': data,
        'summary': {
            'total_revenue': sum(d['revenue'] for d in data),
            'total_orders': sum(d['orders'] for d in data),
            'avg_order_value': sum(d['revenue'] for d in data) / sum(d['orders'] for d in data) if sum(d['orders'] for d in data) > 0 else 0
        }
    }), 200


# ============================================================
# REVENUE - Summary (Tổng quan + so sánh kỳ trước)
# ============================================================

@analytics_bp.route('/revenue/summary', methods=['GET'])
@admin_required
def get_revenue_summary(current_user):
    """Tổng quan doanh thu với so sánh kỳ trước. Query: ?from=&to="""
    from_date, to_date = get_date_range()

    match_filter = {
        'status': {'$nin': ['cancelled', 'pending']},
        'created_at': {'$gte': from_date, '$lte': to_date}
    }
    current_pipeline = [
        {'$match': match_filter},
        {'$group': {
            '_id': None,
            'revenue': {'$sum': '$total'},
            'orders': {'$sum': 1},
            'items_sold': {'$sum': {'$size': {'$ifNull': ['$items', []]}}}
        }}
    ]
    current_result = list(orders_collection.aggregate(current_pipeline))
    current = current_result[0] if current_result else {'revenue': 0, 'orders': 0, 'items_sold': 0}

    delta = to_date - from_date
    prev_to = from_date - timedelta(seconds=1)
    prev_from = prev_to - delta
    prev_pipeline = [
        {'$match': {
            'status': {'$nin': ['cancelled', 'pending']},
            'created_at': {'$gte': prev_from, '$lte': prev_to}
        }},
        {'$group': {
            '_id': None,
            'revenue': {'$sum': '$total'},
            'orders': {'$sum': 1},
            'items_sold': {'$sum': {'$size': {'$ifNull': ['$items', []]}}}
        }}
    ]
    prev_result = list(orders_collection.aggregate(prev_pipeline))
    previous = prev_result[0] if prev_result else {'revenue': 0, 'orders': 0, 'items_sold': 0}

    def pct(curr, prev):
        if not prev or prev == 0:
            return 100.0 if curr > 0 else 0.0
        return round(((curr - prev) / prev) * 100, 2)

    current_aov = current.get('revenue', 0) / current.get('orders', 1) if current.get('orders', 0) > 0 else 0
    previous_aov = previous.get('revenue', 0) / previous.get('orders', 1) if previous.get('orders', 0) > 0 else 0

    return jsonify({
        'from': from_date.isoformat(),
        'to': to_date.isoformat(),
        'current': {
            'revenue': current.get('revenue', 0),
            'orders': current.get('orders', 0),
            'items_sold': current.get('items_sold', 0),
            'aov': current_aov
        },
        'previous': {
            'revenue': previous.get('revenue', 0),
            'orders': previous.get('orders', 0),
            'items_sold': previous.get('items_sold', 0),
            'aov': previous_aov
        },
        'growth': {
            'revenue': pct(current.get('revenue', 0), previous.get('revenue', 0)),
            'orders': pct(current.get('orders', 0), previous.get('orders', 0)),
            'aov': pct(current_aov, previous_aov)
        }
    }), 200


# ============================================================
# REVENUE - Daily (Doanh thu từng ngày, custom range)
# ============================================================

@analytics_bp.route('/revenue/daily', methods=['GET'])
@admin_required
def get_revenue_daily(current_user):
    """Doanh thu từng ngày trong khoảng. Query: ?from=&to="""
    from_date, to_date = get_date_range()

    pipeline = [
        {'$match': {
            'status': {'$nin': ['cancelled', 'pending']},
            'created_at': {'$gte': from_date, '$lte': to_date}
        }},
        {'$group': {
            '_id': {'$dateToString': {'format': '%Y-%m-%d', 'date': '$created_at'}},
            'revenue': {'$sum': '$total'},
            'orders': {'$sum': 1},
            'items_sold': {'$sum': {'$size': {'$ifNull': ['$items', []]}}}
        }},
        {'$sort': {'_id': 1}}
    ]

    data = list(orders_collection.aggregate(pipeline))
    days_map = {d['_id']: d for d in data}
    filled = []
    cur = from_date.date()
    end = to_date.date()
    while cur <= end:
        key = cur.isoformat()
        if key in days_map:
            filled.append(days_map[key])
        else:
            filled.append({'_id': key, 'revenue': 0, 'orders': 0, 'items_sold': 0})
        cur += timedelta(days=1)

    total_revenue = sum(d['revenue'] for d in filled)
    total_orders = sum(d['orders'] for d in filled)

    return jsonify({
        'from': from_date.isoformat(),
        'to': to_date.isoformat(),
        'data': filled,
        'summary': {
            'total_revenue': total_revenue,
            'total_orders': total_orders,
            'days': len(filled),
            'avg_per_day': total_revenue / len(filled) if filled else 0
        }
    }), 200


# ============================================================
# REVENUE - Monthly (Doanh thu 12 tháng trong năm)
# ============================================================

@analytics_bp.route('/revenue/monthly', methods=['GET'])
@admin_required
def get_revenue_monthly(current_user):
    """Doanh thu 12 tháng trong năm. Query: ?year=2026"""
    try:
        year = int(request.args.get('year', datetime.now(timezone.utc).year))
    except (ValueError, TypeError):
        year = datetime.now(timezone.utc).year

    start_date = datetime(year, 1, 1, tzinfo=timezone.utc)
    end_date = datetime(year + 1, 1, 1, tzinfo=timezone.utc)

    pipeline = [
        {'$match': {
            'status': {'$nin': ['cancelled', 'pending']},
            'created_at': {'$gte': start_date, '$lt': end_date}
        }},
        {'$group': {
            '_id': {'$month': '$created_at'},
            'revenue': {'$sum': '$total'},
            'orders': {'$sum': 1},
            'items_sold': {'$sum': {'$size': {'$ifNull': ['$items', []]}}}
        }},
        {'$sort': {'_id': 1}}
    ]

    data = list(orders_collection.aggregate(pipeline))
    months_map = {d['_id']: d for d in data}

    month_names = [
        'Tháng 1', 'Tháng 2', 'Tháng 3', 'Tháng 4', 'Tháng 5', 'Tháng 6',
        'Tháng 7', 'Tháng 8', 'Tháng 9', 'Tháng 10', 'Tháng 11', 'Tháng 12'
    ]
    filled = []
    for m in range(1, 13):
        d = months_map.get(m, {'_id': m, 'revenue': 0, 'orders': 0, 'items_sold': 0})
        filled.append({
            'month': m,
            'name': month_names[m - 1],
            'revenue': d.get('revenue', 0),
            'orders': d.get('orders', 0),
            'items_sold': d.get('items_sold', 0)
        })

    total_revenue = sum(d['revenue'] for d in filled)
    total_orders = sum(d['orders'] for d in filled)
    best = max(filled, key=lambda x: x['revenue']) if filled and total_revenue > 0 else None

    return jsonify({
        'year': year,
        'data': filled,
        'summary': {
            'total_revenue': total_revenue,
            'total_orders': total_orders,
            'avg_per_month': total_revenue / 12 if total_revenue else 0,
            'best_month': best
        }
    }), 200


# ============================================================
# REVENUE - By Category (Doanh thu theo danh mục)
# ============================================================

@analytics_bp.route('/revenue/by-category', methods=['GET'])
@admin_required
def get_revenue_by_category(current_user):
    """Doanh thu theo danh mục. Query: ?from=&to="""
    from_date, to_date = get_date_range()

    pipeline = [
        {'$match': {
            'status': {'$nin': ['cancelled', 'pending']},
            'created_at': {'$gte': from_date, '$lte': to_date}
        }},
        {'$unwind': '$items'},
        {'$lookup': {
            'from': 'products',
            'let': {'pid': '$items.product_id'},
            'pipeline': [
                {'$match': {'$expr': {'$eq': ['$_id', {'$toObjectId': '$$pid'}]}}}
            ],
            'as': 'product_info'
        }},
        {'$unwind': {'path': '$product_info', 'preserveNullAndEmptyArrays': True}},
        {'$group': {
            '_id': {'$ifNull': ['$product_info.category', 'Khác']},
            'revenue': {'$sum': {'$multiply': ['$items.price', '$items.quantity']}},
            'orders': {'$sum': 1},
            'items_sold': {'$sum': '$items.quantity'}
        }},
        {'$sort': {'revenue': -1}}
    ]

    data = list(orders_collection.aggregate(pipeline))
    total_revenue = sum(d['revenue'] for d in data)
    result = []
    for d in data:
        pct = (d['revenue'] / total_revenue * 100) if total_revenue > 0 else 0
        result.append({
            'category': d['_id'] or 'Khác',
            'revenue': d['revenue'],
            'orders': d['orders'],
            'items_sold': d['items_sold'],
            'percentage': round(pct, 2)
        })

    return jsonify({
        'from': from_date.isoformat(),
        'to': to_date.isoformat(),
        'data': result,
        'summary': {
            'total_revenue': total_revenue,
            'total_categories': len(result)
        }
    }), 200


# ============================================================
# REVENUE - Heatmap (Đơn hàng theo Thứ x Giờ)
# ============================================================

@analytics_bp.route('/revenue/heatmap', methods=['GET'])
@admin_required
def get_revenue_heatmap(current_user):
    """Heatmap đơn hàng theo Thứ × Giờ. Query: ?days=30"""
    try:
        days = int(request.args.get('days', 30))
    except (ValueError, TypeError):
        days = 30

    start_date = datetime.now(timezone.utc) - timedelta(days=days)

    pipeline = [
        {'$match': {
            'status': {'$nin': ['cancelled', 'pending']},
            'created_at': {'$gte': start_date}
        }},
        {'$group': {
            '_id': {
                'weekday': {'$dayOfWeek': '$created_at'},
                'hour': {'$hour': '$created_at'}
            },
            'orders': {'$sum': 1},
            'revenue': {'$sum': '$total'}
        }}
    ]

    data = list(orders_collection.aggregate(pipeline))
    weekday_names = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7']
    matrix = []
    for wd in range(1, 8):
        row = {'weekday': wd, 'weekday_name': weekday_names[wd - 1], 'hours': []}
        for h in range(24):
            row['hours'].append({'hour': h, 'orders': 0, 'revenue': 0})
        matrix.append(row)

    for d in data:
        wd = d['_id']['weekday']
        h = d['_id']['hour']
        matrix[wd - 1]['hours'][h]['orders'] = d['orders']
        matrix[wd - 1]['hours'][h]['revenue'] = d['revenue']

    max_orders = max(
        (h['orders'] for row in matrix for h in row['hours']),
        default=1
    ) or 1

    return jsonify({
        'days': days,
        'matrix': matrix,
        'max_orders': max_orders,
        'summary': {
            'total_orders': sum(h['orders'] for row in matrix for h in row['hours']),
            'total_revenue': sum(h['revenue'] for row in matrix for h in row['hours'])
        }
    }), 200


# ============================================================
# RECENT ACTIVITY
# ============================================================

@analytics_bp.route('/activity', methods=['GET'])
@admin_required
def get_recent_activity(current_user):
    limit = int(request.args.get('limit', 20))

    recent_orders = list(orders_collection.find().sort('created_at', -1).limit(limit))
    recent_users = list(users_collection.find().sort('created_at', -1).limit(limit))

    activities = []

    for o in recent_orders:
        o = serialize_order(o)
        user_name = 'Khách hàng'
        try:
            user = users_collection.find_one({'_id': ObjectId(o['user_id'])})
            if user:
                user_name = user.get('full_name') or user.get('username', 'Khách hàng')
        except Exception:
            pass
        activities.append({
            'type': 'order',
            'message': f'Đơn hàng mới #{str(o["_id"])[-6:].upper()} - {user_name}',
            'amount': o.get('total', 0),
            'status': o.get('status', ''),
            'created_at': o.get('created_at', '')
        })

    for u in recent_users:
        u_id = str(u['_id'])
        if any(a['type'] == 'user' and a['id'] == u_id for a in activities):
            continue
        activities.append({
            'type': 'user',
            'id': u_id,
            'message': f'Người dùng mới: {u.get("full_name") or u.get("username", "Unknown")}',
            'created_at': u.get('created_at', '')
        })

    activities.sort(key=lambda x: x.get('created_at') or datetime.min, reverse=True)
    activities = activities[:limit]

    return jsonify({'activities': activities}), 200


# ============================================================
# EXPORT ORDERS
# ============================================================

@analytics_bp.route('/export/orders', methods=['GET'])
@admin_required
def export_orders(current_user):
    status = request.args.get('status')
    start_date = request.args.get('start_date')
    end_date = request.args.get('end_date')

    query = {}
    if status:
        query['status'] = status
    if start_date:
        try:
            start_dt = datetime.fromisoformat(start_date.replace('Z', '+00:00'))
        except (ValueError, AttributeError):
            return jsonify({'error': f'Invalid start_date: {start_date}'}), 400
        query['created_at'] = {'$gte': start_dt}
    if end_date:
        try:
            end_dt = datetime.fromisoformat(end_date.replace('Z', '+00:00'))
        except (ValueError, AttributeError):
            return jsonify({'error': f'Invalid end_date: {end_date}'}), 400
        if 'created_at' not in query:
            query['created_at'] = {}
        query['created_at']['$lte'] = end_dt

    orders = list(orders_collection.find(query).sort('created_at', -1))

    export_data = []
    for o in orders:
        o = serialize_order(o)
        user_name = 'Unknown'
        user_email = ''
        try:
            user = users_collection.find_one({'_id': ObjectId(o['user_id'])})
            if user:
                user_name = user.get('full_name') or user.get('username', 'Unknown')
                user_email = user.get('email', '')
        except Exception:
            pass

        items_summary = '; '.join([
            f"{item.get('name', 'Unknown')} x{item.get('quantity', 1)}"
            for item in o.get('items', [])
        ])

        created_at = o.get('created_at')
        if hasattr(created_at, 'strftime'):
            date_str = created_at.strftime('%Y-%m-%d %H:%M')
        else:
            date_str = str(created_at) if created_at else ''

        export_data.append({
            'Mã đơn': str(o['_id'])[-8:].upper(),
            'Khách hàng': user_name,
            'Email': user_email,
            'Tổng tiền': o.get('total', 0),
            'Trạng thái': o.get('status', ''),
            'Sản phẩm': items_summary,
            'Ngày tạo': date_str
        })

    return jsonify({
        'orders': export_data,
        'total': len(export_data)
    }), 200
