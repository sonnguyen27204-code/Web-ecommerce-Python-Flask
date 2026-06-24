"""
Seed script - Thêm dữ liệu mẫu vào các collection còn trống:
- reviews: 8 đánh giá
- orders: 3 đơn hàng mẫu
"""
from datetime import datetime, timezone, timedelta
from bson import ObjectId
from database import (
    reviews_collection, orders_collection, products_collection, users_collection
)


def seed_reviews():
    """Thêm reviews cho các sản phẩm đã có."""
    existing_reviews = reviews_collection.count_documents({})
    if existing_reviews > 0:
        print(f"Reviews đã có {existing_reviews} records, bỏ qua.")
        return

    users = list(users_collection.find({'role': 'user'}, {'_id': 1}))
    products = list(products_collection.find({}, {'_id': 1, 'name': 1, 'price': 1}))
    if not users or not products:
        print("Cần có users và products trước!")
        return

    reviews_data = [
        {
            'user_id': ObjectId(users[0]['_id']),
            'product_id': ObjectId(products[0]['_id']),
            'order_id': None,
            'rating': 5,
            'comment': 'Sản phẩm tuyệt vời! Camera chụp rất đẹp, pin trâu, màn hình sáng rõ. Giao hàng nhanh, đóng gói cẩn thận.',
            'is_verified': True,
            'is_approved': True,
            'created_at': datetime.now(timezone.utc) - timedelta(days=2),
            'updated_at': datetime.now(timezone.utc) - timedelta(days=2)
        },
        {
            'user_id': ObjectId(users[1 % len(users)]['_id']),
            'product_id': ObjectId(products[1 % len(products)]['_id']),
            'order_id': None,
            'rating': 5,
            'comment': 'Máy ngon, cấu hình mạnh, chơi game mượt. Đáng giá với mức giá này. Cửa hàng tư vấn nhiệt tình.',
            'is_verified': True,
            'is_approved': True,
            'created_at': datetime.now(timezone.utc) - timedelta(days=5),
            'updated_at': datetime.now(timezone.utc) - timedelta(days=5)
        },
        {
            'user_id': ObjectId(users[2 % len(users)]['_id']),
            'product_id': ObjectId(products[4 % len(products)]['_id']),
            'order_id': None,
            'rating': 4,
            'comment': 'MacBook chạy rất mượt, pin ổn. Điểm trừ là giá hơi cao. Nhưng tổng thể rất hài lòng.',
            'is_verified': True,
            'is_approved': True,
            'created_at': datetime.now(timezone.utc) - timedelta(days=7),
            'updated_at': datetime.now(timezone.utc) - timedelta(days=7)
        },
        {
            'user_id': ObjectId(users[0]['_id']),
            'product_id': ObjectId(products[8 % len(products)]['_id']),
            'order_id': None,
            'rating': 5,
            'comment': 'iPad Pro quá đỉnh! Màn hình Liquid Retina XDR siêu đẹp, Apple Pencil viết mượt. Mua thêm keyboard cover luôn.',
            'is_verified': True,
            'is_approved': True,
            'created_at': datetime.now(timezone.utc) - timedelta(days=3),
            'updated_at': datetime.now(timezone.utc) - timedelta(days=3)
        },
        {
            'user_id': ObjectId(users[1 % len(users)]['_id']),
            'product_id': ObjectId(products[7 % len(products)]['_id']),
            'order_id': None,
            'rating': 4,
            'comment': 'Laptop gaming ngon, RGB đẹp, tản nhiệt tốt. Cân game AAA max settings. Hơi nặng để mang theo thôi.',
            'is_verified': True,
            'is_approved': True,
            'created_at': datetime.now(timezone.utc) - timedelta(days=10),
            'updated_at': datetime.now(timezone.utc) - timedelta(days=10)
        },
        {
            'user_id': ObjectId(users[2 % len(users)]['_id']),
            'product_id': ObjectId(products[9 % len(products)]['_id']),
            'order_id': None,
            'rating': 5,
            'comment': 'AirPods Pro 2 nghe nhạc siêu hay, chống ồn chủ động tuyệt vời. USB-C tiện lợi. Đáng mua nhất trong tầm giá!',
            'is_verified': True,
            'is_approved': True,
            'created_at': datetime.now(timezone.utc) - timedelta(days=1),
            'updated_at': datetime.now(timezone.utc) - timedelta(days=1)
        },
        {
            'user_id': ObjectId(users[0]['_id']),
            'product_id': ObjectId(products[3 % len(products)]['_id']),
            'order_id': None,
            'rating': 3,
            'comment': 'Máy dùng ổn nhưng camera không ấn tượng lắm trong điều kiện thiếu sáng. Pin thì tạm được.',
            'is_verified': True,
            'is_approved': True,
            'created_at': datetime.now(timezone.utc) - timedelta(days=15),
            'updated_at': datetime.now(timezone.utc) - timedelta(days=15)
        },
        {
            'user_id': ObjectId(users[1 % len(users)]['_id']),
            'product_id': ObjectId(products[2 % len(products)]['_id']),
            'order_id': None,
            'rating': 5,
            'comment': 'Xiaomi 14 Ultra xứng đáng là flagship! Camera Leica đỉnh cao, snapseed chụp raw siêu nét. Giá rẻ hơn Apple/Samsung.',
            'is_verified': True,
            'is_approved': True,
            'created_at': datetime.now(timezone.utc) - timedelta(days=8),
            'updated_at': datetime.now(timezone.utc) - timedelta(days=8)
        },
        {
            'user_id': ObjectId(users[2 % len(users)]['_id']),
            'product_id': ObjectId(products[5 % len(products)]['_id']),
            'order_id': None,
            'rating': 4,
            'comment': 'MacBook Air M2 nhẹ, mỏng, pin trâu. Phù hợp văn phòng. M2 chip nhanh, không quạt ồn. Mua thêm dock nữa.',
            'is_verified': True,
            'is_approved': True,
            'created_at': datetime.now(timezone.utc) - timedelta(days=12),
            'updated_at': datetime.now(timezone.utc) - timedelta(days=12)
        },
        {
            'user_id': ObjectId(users[0]['_id']),
            'product_id': ObjectId(products[6 % len(products)]['_id']),
            'order_id': None,
            'rating': 5,
            'comment': 'Dell XPS 15 build quality quá tốt, màn 3.5K OLED đen sì tuyệt đẹp. Bàn phím typing cực sướng. Highly recommend!',
            'is_verified': True,
            'is_approved': True,
            'created_at': datetime.now(timezone.utc) - timedelta(days=20),
            'updated_at': datetime.now(timezone.utc) - timedelta(days=20)
        },
    ]

    for r in reviews_data:
        reviews_collection.insert_one(r)
        print(f"  + Review: {r['rating']}★ - {r['comment'][:40]}...")

    print(f"Tổng: {len(reviews_data)} reviews được thêm.")


def seed_orders():
    """Thêm 3 đơn hàng mẫu."""
    existing = orders_collection.count_documents({})
    if existing >= 3:
        print(f"Orders đã có {existing} records, bỏ qua.")
        return

    users = list(users_collection.find({'role': 'user'}, {'_id': 1}))
    products = list(products_collection.find({}, {'_id': 1, 'name': 1, 'price': 1, 'stock': 1}).limit(8))
    if not users or not products:
        print("Cần có users và products trước!")
        return

    now = datetime.now(timezone.utc)

    orders_data = [
        {
            'user_id': ObjectId(users[0]['_id']),
            'items': [
                {'product_id': str(products[0]['_id']), 'name': products[0]['name'], 'price': products[0]['price'], 'quantity': 1, 'image': ''},
                {'product_id': str(products[9 % len(products)]['_id']), 'name': products[9 % len(products)]['name'], 'price': products[9 % len(products)]['price'], 'quantity': 1, 'image': ''},
            ],
            'subtotal': products[0]['price'] + products[9 % len(products)]['price'],
            'shipping': 0,
            'discount': 0,
            'total': products[0]['price'] + products[9 % len(products)]['price'],
            'shipping_info': {
                'name': users[0].get('full_name', 'Trần Sơn Nguyên'),
                'phone': '0901234567',
                'address': '123 Nguyễn Trãi, Quận 1',
                'city': 'TP. Hồ Chí Minh',
                'district': 'Quận 1',
                'ward': 'Phường Bến Nghé'
            },
            'payment_method': 'cod',
            'coupon_code': None,
            'status': 'delivered',
            'created_at': now - timedelta(days=5),
            'updated_at': now - timedelta(days=1)
        },
        {
            'user_id': ObjectId(users[1 % len(users)]['_id']),
            'items': [
                {'product_id': str(products[4]['_id']), 'name': products[4]['name'], 'price': products[4]['price'], 'quantity': 1, 'image': ''},
            ],
            'subtotal': products[4]['price'],
            'shipping': 30000,
            'discount': 3499000,
            'total': products[4]['price'] + 30000 - 3499000,
            'shipping_info': {
                'name': users[1 % len(users)].get('full_name', 'Nguyễn Văn An'),
                'phone': '0912345678',
                'address': '456 Lê Văn Việt, Quận 9',
                'city': 'TP. Hồ Chí Minh',
                'district': 'Quận 9',
                'ward': 'Phường Tăng Nhơn Phú A'
            },
            'payment_method': 'banking',
            'coupon_code': 'WELCOME10',
            'status': 'shipping',
            'created_at': now - timedelta(days=2),
            'updated_at': now - timedelta(hours=6)
        },
        {
            'user_id': ObjectId(users[2 % len(users)]['_id']),
            'items': [
                {'product_id': str(products[1]['_id']), 'name': products[1]['name'], 'price': products[1]['price'], 'quantity': 1, 'image': ''},
                {'product_id': str(products[8]['_id']), 'name': products[8]['name'], 'price': products[8]['price'], 'quantity': 1, 'image': ''},
                {'product_id': str(products[3 % len(products)]['_id']), 'name': products[3 % len(products)]['name'], 'price': products[3 % len(products)]['price'], 'quantity': 1, 'image': ''},
            ],
            'subtotal': products[1]['price'] + products[8]['price'] + products[3 % len(products)]['price'],
            'shipping': 0,
            'discount': 0,
            'total': products[1]['price'] + products[8]['price'] + products[3 % len(products)]['price'],
            'shipping_info': {
                'name': users[2 % len(users)].get('full_name', 'Khách hàng'),
                'phone': '0934567890',
                'address': '789 Trần Não, Quận 2',
                'city': 'TP. Hồ Chí Minh',
                'district': 'Quận 2',
                'ward': 'Phường An Khánh'
            },
            'payment_method': 'cod',
            'coupon_code': None,
            'status': 'confirmed',
            'created_at': now - timedelta(hours=12),
            'updated_at': now - timedelta(hours=2)
        },
    ]

    for o in orders_data:
        result = orders_collection.insert_one(o)
        print(f"  + Order #{str(result.inserted_id)[-6:].upper()} - {o['status']} - {o['shipping_info']['name']}")

    print(f"Tổng: {len(orders_data)} orders được thêm.")


def update_product_stats():
    """Cập nhật avg_rating và review_count cho products dựa trên reviews."""
    from database import reviews_collection as rc

    products = list(products_collection.find({}, {'_id': 1}))
    for p in products:
        pipeline = [
            {'$match': {'product_id': ObjectId(p['_id']), 'is_approved': True}},
            {'$group': {
                '_id': None,
                'avg_rating': {'$avg': '$rating'},
                'count': {'$sum': 1}
            }}
        ]
        result = list(rc.aggregate(pipeline))
        if result:
            products_collection.update_one(
                {'_id': p['_id']},
                {'$set': {
                    'avg_rating': round(result[0]['avg_rating'], 1),
                    'review_count': result[0]['count']
                }}
            )
    print("Product stats updated (avg_rating, review_count).")


if __name__ == '__main__':
    print("=" * 50)
    print("SEEDING DATABASE")
    print("=" * 50)
    print()
    print(">>> Seeding reviews...")
    seed_reviews()
    print()
    print(">>> Seeding orders...")
    seed_orders()
    print()
    print(">>> Updating product stats...")
    update_product_stats()
    print()
    print("=" * 50)
    print("DONE! Database seeded successfully.")
    print("=" * 50)
