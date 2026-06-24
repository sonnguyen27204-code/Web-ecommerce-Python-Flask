import os
import time
from pymongo import MongoClient
from dotenv import load_dotenv

load_dotenv()

MONGO_URI = os.getenv('MONGO_URI', 'mongodb://127.0.0.1:27017/')
DATABASE_NAME = os.getenv('DATABASE_NAME', 'techstore')

is_srv = MONGO_URI.startswith('mongodb+srv://')
is_local = MONGO_URI.startswith('mongodb://127.0.0.1') or MONGO_URI.startswith('mongodb://localhost')

if is_srv:
    # Atlas SRV — pymongo tự động bật TLS, không cần truyền thêm
    client = MongoClient(
        MONGO_URI,
        serverSelectionTimeoutMS=5000,
        connectTimeoutMS=5000,
    )
elif is_local:
    # MongoDB local
    client = MongoClient(
        MONGO_URI,
        serverSelectionTimeoutMS=5000,
        connectTimeoutMS=5000,
    )
else:
    # MongoDB remote (non-SRV) — bật TLS
    client = MongoClient(
        MONGO_URI,
        serverSelectionTimeoutMS=5000,
        connectTimeoutMS=5000,
        tls=True,
        tlsAllowInvalidCertificates=True,
    )

db = client[DATABASE_NAME]

users_collection = db['users']
products_collection = db['products']
categories_collection = db['categories']
orders_collection = db['orders']
carts_collection = db['carts']
addresses_collection = db['addresses']
reviews_collection = db['reviews']
coupons_collection = db['coupons']
token_blacklist_collection = db['token_blacklist']
pending_registrations_collection = db['pending_registrations']


def check_connection():
    """Test MongoDB connection. Returns (ok, message)."""
    try:
        client.admin.command('ping')
        return True, 'connected'
    except Exception as e:
        return False, str(e)[:80]


def init_db():
    """Initialize database with indexes."""
    for attempt in range(3):
        try:
            users_collection.create_index('email', unique=True)
            users_collection.create_index('username', unique=True)
            users_collection.create_index([('created_at', -1)])

            products_collection.create_index('slug', unique=True)
            products_collection.create_index('category_id')
            products_collection.create_index('category_slug')
            products_collection.create_index('is_featured')
            products_collection.create_index([('created_at', -1)])
            products_collection.create_index([('category_id', 1), ('is_featured', 1)])
            products_collection.create_index([('price', 1)])
            products_collection.create_index([('name', 'text'), ('description', 'text')])

            categories_collection.create_index('slug', unique=True)
            categories_collection.create_index('parent_id')

            orders_collection.create_index('user_id')
            orders_collection.create_index([('user_id', 1), ('created_at', -1)])
            orders_collection.create_index([('status', 1), ('created_at', -1)])
            orders_collection.create_index([('created_at', -1)])
            orders_collection.create_index('payment_status')

            carts_collection.create_index('user_id', unique=True)

            addresses_collection.create_index('user_id')
            addresses_collection.create_index([('user_id', 1), ('is_default', -1)])

            reviews_collection.create_index('product_id')
            reviews_collection.create_index('user_id')
            reviews_collection.create_index([('created_at', -1)])
            reviews_collection.create_index([('product_id', 1), ('is_approved', 1)])

            coupons_collection.create_index('code', unique=True)
            coupons_collection.create_index([('expires_at', 1)])
            coupons_collection.create_index([('is_active', 1), ('expires_at', 1)])

            # Token blacklist index for fast lookups + auto-expire
            token_blacklist_collection.create_index('token_hash', unique=True)
            token_blacklist_collection.create_index('user_id')
            token_blacklist_collection.create_index('expires_at')

            # Pending registrations: TTL index tự xoá sau khi expires_at trôi qua
            pending_registrations_collection.create_index('email', unique=True)
            pending_registrations_collection.create_index('expires_at', expireAfterSeconds=0)

            print("Database indexes created successfully!")
            return True
        except Exception as e:
            if attempt < 2:
                print(f"Attempt {attempt + 1} failed: {str(e)[:80]}... Retrying...")
                time.sleep(2)
            else:
                print(f"All attempts failed: {str(e)[:100]}")
                return False
    return False


if __name__ == '__main__':
    init_db()
