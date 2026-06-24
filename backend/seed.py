"""
Seed script to populate database with sample data
Run: python seed.py
"""
from database import users_collection, products_collection, categories_collection, orders_collection, init_db
from datetime import datetime
import bcrypt

def create_admin():
    """Create admin user"""
    hashed_password = bcrypt.hashpw('admin123'.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

    admin = {
        'username': 'admin',
        'email': 'admin@techstore.com',
        'password': hashed_password,
        'full_name': 'Admin User',
        'role': 'admin',
        'phone': '0912345678',
        'address': '123 Admin Street, HCMC',
        'avatar': '',
        'created_at': datetime.utcnow(),
        'updated_at': datetime.utcnow(),
        'is_active': True
    }

    # Check if admin exists
    if users_collection.find_one({'email': 'admin@techstore.com'}):
        print("Admin user already exists")
        return users_collection.find_one({'email': 'admin@techstore.com'})

    result = users_collection.insert_one(admin)
    print(f"Admin created with ID: {result.inserted_id}")
    admin['_id'] = result.inserted_id
    return admin

def create_categories():
    """Create sample categories"""
    categories = [
        {'name': 'Smartphone', 'slug': 'smartphone', 'description': 'Điện thoại thông minh', 'color': '#FF6B6B', 'icon': 'smartphone'},
        {'name': 'Laptop', 'slug': 'laptop', 'description': 'Máy tính xách tay', 'color': '#4ECDC4', 'icon': 'laptop'},
        {'name': 'Tablet', 'slug': 'tablet', 'description': 'Máy tính bảng', 'color': '#45B7D1', 'icon': 'tablet'},
        {'name': 'Tai nghe', 'slug': 'tai-nghe', 'description': 'Tai nghe không dây', 'color': '#96CEB4', 'icon': 'headphones'},
        {'name': 'Phụ kiện', 'slug': 'phu-kien', 'description': 'Phụ kiện công nghệ', 'color': '#DDA0DD', 'icon': 'accessories'},
        {'name': 'Gaming', 'slug': 'gaming', 'description': 'Thiết bị gaming', 'color': '#9B59B6', 'icon': 'gaming'},
        {'name': 'Thời trang nam', 'slug': 'thoi-trang-nam', 'description': 'Thời trang cho nam', 'color': '#3498DB', 'icon': 'shirt'},
        {'name': 'Thời trang nữ', 'slug': 'thoi-trang-nu', 'description': 'Thời trang cho nữ', 'color': '#E91E63', 'icon': 'dress'},
        {'name': 'Giày dép', 'slug': 'giay-dep', 'description': 'Giày dép thời trang', 'color': '#795548', 'icon': 'shoe'},
        {'name': 'Túi xách', 'slug': 'tui-xach', 'description': 'Túi xách các loại', 'color': '#8D6E63', 'icon': 'bag'},
    ]

    created_categories = []
    for cat in categories:
        existing = categories_collection.find_one({'slug': cat['slug']})
        if existing:
            print(f"Category '{cat['name']}' already exists")
            created_categories.append(existing)
        else:
            cat.update({
                'parent_id': None,
                'image': '',
                'is_active': True,
                'order': len(created_categories),
                'created_at': datetime.utcnow(),
                'updated_at': datetime.utcnow()
            })
            result = categories_collection.insert_one(cat)
            cat['_id'] = result.inserted_id
            print(f"Category '{cat['name']}' created")
            created_categories.append(cat)

    return created_categories

def create_products(categories):
    """Create sample products"""
    products = [
        {
            'name': 'iPhone 15 Pro Max',
            'price': 32990000,
            'original_price': 35990000,
            'category_slug': 'smartphone',
            'description': 'iPhone 15 Pro Max với chip A17 Pro, màn hình Super Retina XDR 6.7 inch, camera 48MP, khung titanium cao cấp.',
            'images': ['https://images.unsplash.com/photo-1592750475338-74b7b21085ab?w=400&h=400&fit=crop'],
            'stock': 50,
            'featured': True,
            'brand': 'Apple'
        },
        {
            'name': 'Samsung Galaxy S24 Ultra',
            'price': 27990000,
            'original_price': 29990000,
            'category_slug': 'smartphone',
            'description': 'Samsung Galaxy S24 Ultra với S Pen tích hợp, camera 200MP, màn hình Dynamic AMOLED 2X 6.8 inch.',
            'images': ['https://images.unsplash.com/photo-1610945265064-0e34e5519bbf?w=400&h=400&fit=crop'],
            'stock': 45,
            'featured': True,
            'brand': 'Samsung'
        },
        {
            'name': 'MacBook Pro M3 Max 16"',
            'price': 72990000,
            'original_price': 79990000,
            'category_slug': 'laptop',
            'description': 'MacBook Pro M3 Max với chip M3 Max, màn hình Liquid Retina XDR 16 inch, 36GB RAM, 1TB SSD.',
            'images': ['https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=400&h=400&fit=crop'],
            'stock': 20,
            'featured': True,
            'brand': 'Apple'
        },
        {
            'name': 'ASUS ROG Zephyrus G16',
            'price': 45990000,
            'original_price': 49990000,
            'category_slug': 'laptop',
            'description': 'ASUS ROG Zephyrus G16 với Intel Core i9, RTX 4070, màn hình 16 inch 240Hz OLED.',
            'images': ['https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=400&h=400&fit=crop'],
            'stock': 15,
            'featured': True,
            'brand': 'ASUS'
        },
        {
            'name': 'Sony WH-1000XM5',
            'price': 7990000,
            'original_price': 9990000,
            'category_slug': 'tai-nghe',
            'description': 'Tai nghe Sony WH-1000XM5 với công nghệ khử tiếng ồn hàng đầu, pin 30 giờ, driver 30mm.',
            'images': ['https://images.unsplash.com/photo-1618366712010-f4ae9c647dcb?w=400&h=400&fit=crop'],
            'stock': 100,
            'featured': True,
            'brand': 'Sony'
        },
        {
            'name': 'AirPods Pro 2',
            'price': 6490000,
            'original_price': 7490000,
            'category_slug': 'tai-nghe',
            'description': 'AirPods Pro 2 với chip H2, khử tiếng ồn chủ động, Spatial Audio, chống nước IPX4.',
            'images': ['https://images.unsplash.com/photo-1600294037681-c80b4cb5b434?w=400&h=400&fit=crop'],
            'stock': 150,
            'featured': True,
            'brand': 'Apple'
        },
        {
            'name': 'Apple Watch Ultra 2',
            'price': 18990000,
            'original_price': 19990000,
            'category_slug': 'phu-kien',
            'description': 'Apple Watch Ultra 2 với titanium grade 5, màn hình Sapphire 49mm, 36 giờ pin.',
            'images': ['https://images.unsplash.com/photo-1434493789847-2f02dc6ca35d?w=400&h=400&fit=crop'],
            'stock': 30,
            'featured': True,
            'brand': 'Apple'
        },
        {
            'name': 'PlayStation 5 Slim',
            'price': 14990000,
            'original_price': 16990000,
            'category_slug': 'gaming',
            'description': 'PlayStation 5 với SSD 825GB, hỗ trợ 4K/120fps, Ray tracing, DualSense controller.',
            'images': ['https://images.unsplash.com/photo-1606144042614-b2417e99c4e3?w=400&h=400&fit=crop'],
            'stock': 25,
            'featured': True,
            'brand': 'Sony'
        },
        {
            'name': 'Nike Air Max 90',
            'price': 3500000,
            'original_price': 4500000,
            'category_slug': 'giay-dep',
            'description': 'Giày thể thao Nike Air Max 90, thiết kế sneaker iconic, đế Air cushion êm ái.',
            'images': ['https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=400&h=400&fit=crop'],
            'stock': 80,
            'featured': True,
            'brand': 'Nike'
        },
        {
            'name': 'Áo sơ mi nam cao cấp',
            'price': 590000,
            'original_price': 890000,
            'category_slug': 'thoi-trang-nam',
            'description': 'Áo sơ mi nam form Regular, vải cotton 100%, nhiều màu sắc lựa chọn.',
            'images': ['https://images.unsplash.com/photo-1596755094514-f87e34085b2c?w=400&h=400&fit=crop'],
            'stock': 200,
            'featured': True,
            'brand': 'Generic'
        },
    ]

    category_map = {c['slug']: c for c in categories}
    count = 0

    for product in products:
        # Check if product exists
        if products_collection.find_one({'slug': product['name'].lower().replace(' ', '-').replace("'", "")}):
            print(f"Product '{product['name']}' already exists")
            continue

        cat_slug = product.pop('category_slug')
        cat = category_map.get(cat_slug)

        product.update({
            'slug': product['name'].lower().replace(' ', '-').replace("'", ""),
            'category_id': cat['_id'] if cat else None,
            'category_name': cat['name'] if cat else '',
            'specifications': {},
            'created_at': datetime.utcnow(),
            'updated_at': datetime.utcnow(),
            'created_by': None
        })

        products_collection.insert_one(product)
        print(f"Product '{product['name']}' created")
        count += 1

    print(f"\n{count} products created")

def main():
    print("🚀 Seeding database...")
    print("=" * 50)

    init_db()

    print("\n📦 Creating admin user...")
    create_admin()

    print("\n📂 Creating categories...")
    categories = create_categories()

    print("\n📦 Creating products...")
    create_products(categories)

    print("\n" + "=" * 50)
    print("✅ Seeding completed!")
    print("\nAdmin login: admin@techstore.com / admin123")

if __name__ == '__main__':
    main()
