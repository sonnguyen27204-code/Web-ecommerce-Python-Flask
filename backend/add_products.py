#!/usr/bin/env python3
"""Add products to MongoDB database"""
import sys
sys.path.insert(0, '/Users/transonnguyen/Downloads/frontend ecom/backend')

from database import products_collection, categories_collection
from datetime import datetime
import random

# Sample products data
PRODUCTS = [
    # Gaming
    {
        "name": "PlayStation 5 Console",
        "slug": "playstation-5",
        "price": 14990000,
        "original_price": 16990000,
        "description": "Console thế hệ mới từ Sony với hiệu năng vượt trội, hỗ trợ 4K 120fps, ray tracing.",
        "category": "Gaming",
        "category_slug": "gaming",
        "images": ["https://images.unsplash.com/photo-1606144042614-b2417e99c4e3?w=600&h=600&fit=crop"],
        "stock": 25,
        "rating": 4.8,
        "sold": 156,
        "featured": True
    },
    {
        "name": "Xbox Series X",
        "slug": "xbox-series-x",
        "price": 13990000,
        "original_price": 15990000,
        "description": "Console mạnh nhất của Microsoft, 12 TFLOPS, 4K 120fps, Quick Resume.",
        "category": "Gaming",
        "category_slug": "gaming",
        "images": ["https://images.unsplash.com/photo-1621259182978-fbf93132d53d?w=600&h=600&fit=crop"],
        "stock": 20,
        "rating": 4.7,
        "sold": 89,
        "featured": True
    },
    {
        "name": "Nintendo Switch OLED",
        "slug": "nintendo-switch-oled",
        "price": 9990000,
        "original_price": 10990000,
        "description": "Máy chơi game cầm tay với màn hình OLED 7 inch, pin trâu.",
        "category": "Gaming",
        "category_slug": "gaming",
        "images": ["https://images.unsplash.com/photo-1578303512597-81e6cc155b3e?w=600&h=600&fit=crop"],
        "stock": 35,
        "rating": 4.9,
        "sold": 234,
        "featured": True
    },
    
    # Laptop
    {
        "name": "MacBook Pro 14 M3 Pro",
        "slug": "macbook-pro-14-m3-pro",
        "price": 62990000,
        "original_price": 69990000,
        "description": "Chip M3 Pro 12-core, 18GB RAM, SSD 512GB, Liquid Retina XDR.",
        "category": "Laptop",
        "category_slug": "laptop",
        "images": ["https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=600&h=600&fit=crop"],
        "stock": 15,
        "rating": 4.9,
        "sold": 67,
        "featured": True
    },
    {
        "name": "Dell XPS 15",
        "slug": "dell-xps-15",
        "price": 45990000,
        "original_price": 52990000,
        "description": "Intel Core i9, 32GB RAM, RTX 4060, màn hình 3.5K OLED.",
        "category": "Laptop",
        "category_slug": "laptop",
        "images": ["https://images.unsplash.com/photo-1593642632559-0c6d3fc62b89?w=600&h=600&fit=crop"],
        "stock": 12,
        "rating": 4.6,
        "sold": 45,
        "featured": False
    },
    {
        "name": "ASUS ROG Zephyrus G14",
        "slug": "asus-rog-zephyrus-g14",
        "price": 42990000,
        "original_price": 47990000,
        "description": "AMD Ryzen 9, 32GB RAM, RTX 4070, màn hình 165Hz.",
        "category": "Laptop",
        "category_slug": "laptop",
        "images": ["https://images.unsplash.com/photo-1603302576837-37561b2e2302?w=600&h=600&fit=crop"],
        "stock": 18,
        "rating": 4.7,
        "sold": 78,
        "featured": True
    },
    
    # Smartphone
    {
        "name": "iPhone 16 Pro Max",
        "slug": "iphone-16-pro-max",
        "price": 44990000,
        "original_price": 49990000,
        "description": "A18 Pro chip, Camera 48MP, Titan Grade 5, Action Button.",
        "category": "Smartphone",
        "category_slug": "smartphone",
        "images": ["https://images.unsplash.com/photo-1592750475338-74b7b21085ab?w=600&h=600&fit=crop"],
        "stock": 50,
        "rating": 4.9,
        "sold": 312,
        "featured": True
    },
    {
        "name": "Samsung Galaxy S24 Ultra",
        "slug": "samsung-galaxy-s24-ultra",
        "price": 38990000,
        "original_price": 44990000,
        "description": "Snapdragon 8 Gen 3, 200MP camera, S Pen tích hợp, AI features.",
        "category": "Smartphone",
        "category_slug": "smartphone",
        "images": ["https://images.unsplash.com/photo-1610945415295-d9bbf067e59c?w=600&h=600&fit=crop"],
        "stock": 40,
        "rating": 4.8,
        "sold": 189,
        "featured": True
    },
    {
        "name": "Google Pixel 9 Pro",
        "slug": "google-pixel-9-pro",
        "price": 32990000,
        "original_price": 36990000,
        "description": "Tensor G4, Camera AI, 7 năm cập nhật Android.",
        "category": "Smartphone",
        "category_slug": "smartphone",
        "images": ["https://images.unsplash.com/photo-1598327105666-5b89351aff97?w=600&h=600&fit=crop"],
        "stock": 30,
        "rating": 4.7,
        "sold": 98,
        "featured": False
    },
    
    # Audio
    {
        "name": "AirPods Pro 2",
        "slug": "airpods-pro-2",
        "price": 7990000,
        "original_price": 8990000,
        "description": "Chống ồn chủ động, Spatial Audio, USB-C, pin 6h.",
        "category": "Audio",
        "category_slug": "audio",
        "images": ["https://images.unsplash.com/photo-1600294037681-c80b4cb5b434?w=600&h=600&fit=crop"],
        "stock": 100,
        "rating": 4.8,
        "sold": 456,
        "featured": True
    },
    {
        "name": "Sony WH-1000XM5",
        "slug": "sony-wh-1000xm5",
        "price": 9990000,
        "original_price": 11990000,
        "description": "Tai nghe chống ồn tốt nhất, 30h pin, LDAC.",
        "category": "Audio",
        "category_slug": "audio",
        "images": ["https://images.unsplash.com/photo-1618366712010-f4ae9c647dcb?w=600&h=600&fit=crop"],
        "stock": 60,
        "rating": 4.9,
        "sold": 234,
        "featured": True
    },
    
    # Fashion
    {
        "name": "Áo Hoodie Nike Essential",
        "slug": "ao-hoodie-nike-essential",
        "price": 1890000,
        "original_price": 2290000,
        "description": "Chất liệu cotton 100%, form regular fit, nhiều màu.",
        "category": "Fashion",
        "category_slug": "fashion",
        "images": ["https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=600&h=600&fit=crop"],
        "stock": 200,
        "rating": 4.5,
        "sold": 567,
        "featured": False
    },
    {
        "name": "Giày Nike Air Max 90",
        "slug": "giay-nike-air-max-90",
        "price": 4590000,
        "original_price": 5290000,
        "description": "Thiết kế classic, đệm Air Max êm ái, nhiều màu hot.",
        "category": "Fashion",
        "category_slug": "fashion",
        "images": ["https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600&h=600&fit=crop"],
        "stock": 150,
        "rating": 4.7,
        "sold": 890,
        "featured": True
    },
    {
        "name": "Adidas Ultraboost 23",
        "slug": "adidas-ultraboost-23",
        "price": 5990000,
        "original_price": 6990000,
        "description": "Công nghệ Boost đệm êm, Primeknit upper thoáng khí.",
        "category": "Fashion",
        "category_slug": "fashion",
        "images": ["https://images.unsplash.com/photo-1608231387042-66d1773070a5?w=600&h=600&fit=crop"],
        "stock": 80,
        "rating": 4.6,
        "sold": 234,
        "featured": False
    },
    
    # Accessories
    {
        "name": "Apple Watch Ultra 2",
        "slug": "apple-watch-ultra-2",
        "price": 24990000,
        "original_price": 27990000,
        "description": "Titanium case, 49mm, GPS + Cellular, 36h pin.",
        "category": "Accessories",
        "category_slug": "accessories",
        "images": ["https://images.unsplash.com/photo-1434493789847-2f02dc6ca35d?w=600&h=600&fit=crop"],
        "stock": 35,
        "rating": 4.9,
        "sold": 123,
        "featured": True
    },
    {
        "name": "Samsung Galaxy Watch 6",
        "slug": "samsung-galaxy-watch-6",
        "price": 8990000,
        "original_price": 10990000,
        "description": "Super AMOLED, Exynos W930, theo dõi sức khỏe toàn diện.",
        "category": "Accessories",
        "category_slug": "accessories",
        "images": ["https://images.unsplash.com/photo-1579586337278-3befd40fd17a?w=600&h=600&fit=crop"],
        "stock": 45,
        "rating": 4.6,
        "sold": 156,
        "featured": False
    },
    {
        "name": "Logitech MX Master 3S",
        "slug": "logitech-mx-master-3s",
        "price": 3490000,
        "original_price": 3990000,
        "description": "Chuột không dây cao cấp, scroll MagSpeed, Quiet Click.",
        "category": "Accessories",
        "category_slug": "accessories",
        "images": ["https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=600&h=600&fit=crop"],
        "stock": 70,
        "rating": 4.8,
        "sold": 345,
        "featured": True
    },
    {
        "name": "Bàn phím Keychron K8 Pro",
        "slug": "keychron-k8-pro",
        "price": 3990000,
        "original_price": 4590000,
        "description": "Bàn phím mechanical wireless, hot-swappable, QMK/VIA.",
        "category": "Accessories",
        "category_slug": "accessories",
        "images": ["https://images.unsplash.com/photo-1618384887929-16ec33fab9ef?w=600&h=600&fit=crop"],
        "stock": 55,
        "rating": 4.7,
        "sold": 189,
        "featured": False
    }
]

# Categories
CATEGORIES = [
    {"name": "Gaming", "slug": "gaming", "icon": "🎮", "product_count": 3},
    {"name": "Laptop", "slug": "laptop", "icon": "💻", "product_count": 3},
    {"name": "Smartphone", "slug": "smartphone", "icon": "📱", "product_count": 3},
    {"name": "Audio", "slug": "audio", "icon": "🎧", "product_count": 2},
    {"name": "Fashion", "slug": "fashion", "icon": "👕", "product_count": 3},
    {"name": "Accessories", "slug": "accessories", "icon": "⌨️", "product_count": 4},
]

def add_products():
    print("🚀 Adding products to database...")
    
    # Clear existing products
    products_collection.delete_many({})
    categories_collection.delete_many({})
    
    # Add categories
    for cat in CATEGORIES:
        cat['_id'] = cat['slug']
        categories_collection.insert_one(cat)
    print(f"✅ Added {len(CATEGORIES)} categories")
    
    # Add products
    for product in PRODUCTS:
        product['created_at'] = datetime.utcnow()
        product['updated_at'] = datetime.utcnow()
    
    result = products_collection.insert_many(PRODUCTS)
    print(f"✅ Added {len(PRODUCTS)} products")
    
    print("\n📊 Product Summary:")
    for cat in CATEGORIES:
        count = products_collection.count_documents({'category_slug': cat['slug']})
        print(f"  {cat['icon']} {cat['name']}: {count} products")
    
    print("\n✅ Done! Total products:", products_collection.count_documents({}))

if __name__ == '__main__':
    add_products()
