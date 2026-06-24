"""
Revenue Export - Xuất báo cáo doanh thu ra file Excel (.xlsx)
Sử dụng openpyxl để tạo file Excel đa sheet.
"""
from datetime import datetime, timezone, timedelta
from io import BytesIO
from flask import Blueprint, request, send_file
from bson import ObjectId

try:
    from openpyxl import Workbook
    from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
    from openpyxl.utils import get_column_letter
    OPENPYXL_AVAILABLE = True
except ImportError:
    OPENPYXL_AVAILABLE = False
    Workbook = None

from database import orders_collection, products_collection, users_collection
from utils.auth import admin_required

revenue_export_bp = Blueprint('revenue_export', __name__)


def parse_date_param(param_name, default=None):
    val = request.args.get(param_name)
    if not val:
        return default
    try:
        return datetime.fromisoformat(val.replace('Z', '+00:00'))
    except (ValueError, AttributeError):
        return default


def get_date_range():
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


def style_header_row(ws, row_num=1, max_col=10):
    """Style cho header row: Bold + background + border."""
    if not OPENPYXL_AVAILABLE:
        return
    header_font = Font(name='Arial', size=11, bold=True, color='FFFFFF')
    header_fill = PatternFill(start_color='FF3B30', end_color='FF3B30', fill_type='solid')
    thin_border = Border(
        left=Side(style='thin', color='CCCCCC'),
        right=Side(style='thin', color='CCCCCC'),
        top=Side(style='thin', color='CCCCCC'),
        bottom=Side(style='thin', color='CCCCCC')
    )
    center = Alignment(horizontal='center', vertical='center', wrap_text=True)
    for col in range(1, max_col + 1):
        cell = ws.cell(row=row_num, column=col)
        if cell.value is not None:
            cell.font = header_font
            cell.fill = header_fill
            cell.alignment = center
            cell.border = thin_border
    ws.row_dimensions[row_num].height = 28


def style_data_rows(ws, start_row, end_row, max_col):
    if not OPENPYXL_AVAILABLE:
        return
    thin_border = Border(
        left=Side(style='thin', color='EEEEEE'),
        right=Side(style='thin', color='EEEEEE'),
        top=Side(style='thin', color='EEEEEE'),
        bottom=Side(style='thin', color='EEEEEE')
    )
    data_font = Font(name='Arial', size=10)
    for r in range(start_row, end_row + 1):
        for c in range(1, max_col + 1):
            cell = ws.cell(row=r, column=c)
            cell.border = thin_border
            cell.font = data_font
            if c == 1 or c == max_col:
                cell.alignment = Alignment(horizontal='center', vertical='center')
            else:
                cell.alignment = Alignment(horizontal='left', vertical='center')


def autosize_columns(ws, min_width=12, max_width=40):
    if not OPENPYXL_AVAILABLE:
        return
    for col in ws.columns:
        max_len = 0
        col_letter = None
        for cell in col:
            try:
                col_letter = cell.column_letter
            except AttributeError:
                continue
            if cell.value is not None:
                cell_len = len(str(cell.value))
                if cell_len > max_len:
                    max_len = cell_len
        if col_letter:
            width = min(max(max_len + 2, min_width), max_width)
            ws.column_dimensions[col_letter].width = width


# ============================================================
# EXPORT REVENUE TO EXCEL
# ============================================================

@revenue_export_bp.route('/export/revenue', methods=['GET'])
@admin_required
def export_revenue_excel(current_user):
    """
    Xuất báo cáo doanh thu ra file Excel đa sheet.
    Query: ?from=2026-06-01&to=2026-06-30
    Sheets:
      1. Tổng quan
      2. Doanh thu theo ngày
      3. Doanh thu theo danh mục
      4. Top sản phẩm
      5. Chi tiết đơn hàng
    """
    if not OPENPYXL_AVAILABLE:
        return {'error': 'openpyxl chưa được cài đặt. Chạy: pip install openpyxl'}, 500

    from_date, to_date = get_date_range()
    match_filter = {
        'status': {'$nin': ['cancelled', 'pending']},
        'created_at': {'$gte': from_date, '$lte': to_date}
    }

    wb = Workbook()

    # ===== SHEET 1: TỔNG QUAN =====
    ws1 = wb.active
    ws1.title = 'Tổng quan'

    ws1['A1'] = 'BÁO CÁO DOANH THU'
    ws1['A1'].font = Font(name='Arial', size=18, bold=True, color='FF3B30')
    ws1.merge_cells('A1:D1')
    ws1.row_dimensions[1].height = 32

    ws1['A2'] = f'Từ ngày: {from_date.strftime("%d/%m/%Y")}  -  Đến ngày: {to_date.strftime("%d/%m/%Y")}'
    ws1['A2'].font = Font(name='Arial', size=11, italic=True, color='666666')
    ws1.merge_cells('A2:D2')

    ws1['A3'] = f'Xuất lúc: {datetime.now().strftime("%d/%m/%Y %H:%M:%S")}'
    ws1['A3'].font = Font(name='Arial', size=10, color='999999')
    ws1.merge_cells('A3:D3')

    # Tính tổng quan
    summary_pipeline = [
        {'$match': match_filter},
        {'$group': {
            '_id': None,
            'revenue': {'$sum': '$total'},
            'orders': {'$sum': 1},
            'items_sold': {'$sum': {'$size': {'$ifNull': ['$items', []]}}}
        }}
    ]
    summary = list(orders_collection.aggregate(summary_pipeline))
    s = summary[0] if summary else {'revenue': 0, 'orders': 0, 'items_sold': 0}
    aov = (s['revenue'] / s['orders']) if s['orders'] > 0 else 0

    # Header
    ws1['A5'] = 'Chỉ số'
    ws1['B5'] = 'Giá trị'
    style_header_row(ws1, 5, 2)

    # Data
    rows_summary = [
        ('Tổng doanh thu', s['revenue']),
        ('Số đơn hàng', s['orders']),
        ('Sản phẩm đã bán', s['items_sold']),
        ('Giá trị đơn trung bình (AOV)', aov),
    ]
    for i, (label, val) in enumerate(rows_summary, start=6):
        ws1.cell(row=i, column=1, value=label)
        cell = ws1.cell(row=i, column=2, value=val)
        if i == 6:  # Doanh thu - format VND
            cell.number_format = '#,##0'
        elif i == 7 or i == 8:  # Số đơn / sản phẩm
            cell.number_format = '#,##0'
        else:  # AOV
            cell.number_format = '#,##0'
    style_data_rows(ws1, 6, 9, 2)
    autosize_columns(ws1, min_width=20)

    # ===== SHEET 2: DOANH THU THEO NGÀY =====
    ws2 = wb.create_sheet('Doanh thu theo ngày')
    headers2 = ['Ngày', 'Doanh thu (VND)', 'Số đơn', 'Sản phẩm bán']
    for col, h in enumerate(headers2, start=1):
        ws2.cell(row=1, column=col, value=h)
    style_header_row(ws2, 1, len(headers2))

    daily_pipeline = [
        {'$match': match_filter},
        {'$group': {
            '_id': {'$dateToString': {'format': '%Y-%m-%d', 'date': '$created_at'}},
            'revenue': {'$sum': '$total'},
            'orders': {'$sum': 1},
            'items_sold': {'$sum': {'$size': {'$ifNull': ['$items', []]}}}
        }},
        {'$sort': {'_id': 1}}
    ]
    daily = list(orders_collection.aggregate(daily_pipeline))
    days_map = {d['_id']: d for d in daily}
    cur = from_date.date()
    end = to_date.date()
    row_i = 2
    while cur <= end:
        key = cur.isoformat()
        d = days_map.get(key, {'_id': key, 'revenue': 0, 'orders': 0, 'items_sold': 0})
        ws2.cell(row=row_i, column=1, value=cur.strftime('%d/%m/%Y'))
        ws2.cell(row=row_i, column=2, value=d.get('revenue', 0)).number_format = '#,##0'
        ws2.cell(row=row_i, column=3, value=d.get('orders', 0)).number_format = '#,##0'
        ws2.cell(row=row_i, column=4, value=d.get('items_sold', 0)).number_format = '#,##0'
        row_i += 1
        cur += timedelta(days=1)

    if row_i > 2:
        style_data_rows(ws2, 2, row_i - 1, len(headers2))
    autosize_columns(ws2, min_width=15)

    # ===== SHEET 3: DOANH THU THEO DANH MỤC =====
    ws3 = wb.create_sheet('Doanh thu theo danh mục')
    headers3 = ['Danh mục', 'Doanh thu (VND)', 'Số đơn', 'Sản phẩm bán', 'Tỷ lệ %']
    for col, h in enumerate(headers3, start=1):
        ws3.cell(row=1, column=col, value=h)
    style_header_row(ws3, 1, len(headers3))

    cat_pipeline = [
        {'$match': match_filter},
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
    cat_data = list(orders_collection.aggregate(cat_pipeline))
    total_cat_rev = sum(d['revenue'] for d in cat_data)
    for i, d in enumerate(cat_data, start=2):
        pct = (d['revenue'] / total_cat_rev * 100) if total_cat_rev > 0 else 0
        ws3.cell(row=i, column=1, value=d['_id'] or 'Khác')
        ws3.cell(row=i, column=2, value=d['revenue']).number_format = '#,##0'
        ws3.cell(row=i, column=3, value=d['orders']).number_format = '#,##0'
        ws3.cell(row=i, column=4, value=d['items_sold']).number_format = '#,##0'
        ws3.cell(row=i, column=5, value=pct / 100).number_format = '0.00%'
    if cat_data:
        style_data_rows(ws3, 2, len(cat_data) + 1, len(headers3))
    autosize_columns(ws3, min_width=18)

    # ===== SHEET 4: TOP SẢN PHẨM =====
    ws4 = wb.create_sheet('Top sản phẩm')
    headers4 = ['#', 'Tên sản phẩm', 'Số lượng bán', 'Doanh thu (VND)']
    for col, h in enumerate(headers4, start=1):
        ws4.cell(row=1, column=col, value=h)
    style_header_row(ws4, 1, len(headers4))

    top_pipeline = [
        {'$match': match_filter},
        {'$unwind': '$items'},
        {'$group': {
            '_id': '$items.product_id',
            'name': {'$first': '$items.name'},
            'total_quantity': {'$sum': '$items.quantity'},
            'total_revenue': {'$sum': {'$multiply': ['$items.price', '$items.quantity']}}
        }},
        {'$sort': {'total_quantity': -1}},
        {'$limit': 20}
    ]
    top_products = list(orders_collection.aggregate(top_pipeline))
    for i, p in enumerate(top_products, start=2):
        ws4.cell(row=i, column=1, value=i - 1)
        ws4.cell(row=i, column=2, value=p['name'])
        ws4.cell(row=i, column=3, value=p['total_quantity']).number_format = '#,##0'
        ws4.cell(row=i, column=4, value=p['total_revenue']).number_format = '#,##0'
    if top_products:
        style_data_rows(ws4, 2, len(top_products) + 1, len(headers4))
    autosize_columns(ws4, min_width=15, max_width=50)

    # ===== SHEET 5: CHI TIẾT ĐƠN HÀNG =====
    ws5 = wb.create_sheet('Chi tiết đơn hàng')
    headers5 = ['Mã đơn', 'Khách hàng', 'Email', 'Tổng tiền (VND)', 'Trạng thái', 'Sản phẩm', 'Ngày tạo']
    for col, h in enumerate(headers5, start=1):
        ws5.cell(row=1, column=col, value=h)
    style_header_row(ws5, 1, len(headers5))

    status_map = {
        'pending': 'Chờ xử lý', 'confirmed': 'Đã xác nhận',
        'shipping': 'Đang giao', 'delivered': 'Đã giao', 'cancelled': 'Đã hủy'
    }
    orders = list(orders_collection.find(match_filter).sort('created_at', -1).limit(1000))
    for i, o in enumerate(orders, start=2):
        user_name = 'Unknown'
        user_email = ''
        try:
            user = users_collection.find_one({'_id': ObjectId(o['user_id'])})
            if user:
                user_name = user.get('full_name') or user.get('username', 'Unknown')
                user_email = user.get('email', '')
        except Exception:
            pass
        items_str = '; '.join([
            f"{item.get('name', '?')} x{item.get('quantity', 1)}"
            for item in o.get('items', [])
        ])
        ws5.cell(row=i, column=1, value=str(o['_id'])[-8:].upper())
        ws5.cell(row=i, column=2, value=user_name)
        ws5.cell(row=i, column=3, value=user_email)
        ws5.cell(row=i, column=4, value=o.get('total', 0)).number_format = '#,##0'
        ws5.cell(row=i, column=5, value=status_map.get(o.get('status', ''), o.get('status', '')))
        ws5.cell(row=i, column=6, value=items_str)
        created_at = o.get('created_at')
        if hasattr(created_at, 'strftime'):
            date_str = created_at.strftime('%d/%m/%Y %H:%M')
        else:
            date_str = str(created_at) if created_at else ''
        ws5.cell(row=i, column=7, value=date_str)
    if orders:
        style_data_rows(ws5, 2, len(orders) + 1, len(headers5))
    autosize_columns(ws5, min_width=12, max_width=60)

    # Lưu vào buffer
    buffer = BytesIO()
    wb.save(buffer)
    buffer.seek(0)

    filename = f"bao_cao_doanh_thu_{from_date.strftime('%Y%m%d')}_{to_date.strftime('%Y%m%d')}.xlsx"
    return send_file(
        buffer,
        as_attachment=True,
        download_name=filename,
        mimetype='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    )
