import os
from datetime import timedelta
from flask import Flask, jsonify
from flask_cors import CORS
from dotenv import load_dotenv

load_dotenv()


def create_app():
    app = Flask(__name__)

    app.config['JWT_SECRET_KEY'] = os.getenv('JWT_SECRET_KEY', 'dev-secret-key-change-in-production')
    app.config['JWT_ACCESS_TOKEN_EXPIRES'] = timedelta(milliseconds=int(os.getenv('JWT_ACCESS_TOKEN_EXPIRES', 8640000)))
    app.config['DEBUG'] = os.getenv('DEBUG', 'True').lower() == 'true'
    app.config['DATABASE_NAME'] = os.getenv('DATABASE_NAME', 'techstore')

    from database import (
        db, client, users_collection, products_collection,
        categories_collection, orders_collection, carts_collection,
        addresses_collection, check_connection, init_db,
        reviews_collection, coupons_collection
    )

    # Khởi tạo indexes ngay khi app start (an toàn, idempotent)
    try:
        init_db()
    except Exception as e:
        print(f"Warning: init_db failed: {e}")
    app.db = db
    app.mongo_client = client
    app.users_collection = users_collection
    app.products_collection = products_collection
    app.categories_collection = categories_collection
    app.orders_collection = orders_collection
    app.carts_collection = carts_collection
    app.addresses_collection = addresses_collection
    app.reviews_collection = reviews_collection
    app.coupons_collection = coupons_collection

    CORS(app,
         resources={r"/api/*": {"origins": "*"}},
         supports_credentials=True,
         methods=['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
         allow_headers=['Content-Type', 'Authorization'])

    from routes.auth import auth_bp
    from routes.users import users_bp
    from routes.products import products_bp
    from routes.categories import categories_bp
    from routes.orders import orders_bp
    from routes.admin_orders import admin_orders_bp
    from routes.cart import cart_bp
    from routes.addresses import addresses_bp
    from routes.reviews import reviews_bp
    from routes.coupons import coupons_bp
    from routes.analytics import analytics_bp
    from routes.revenue_export import revenue_export_bp

    app.register_blueprint(auth_bp, url_prefix='/api/auth')
    app.register_blueprint(users_bp, url_prefix='/api/users')
    app.register_blueprint(products_bp, url_prefix='/api/products')
    app.register_blueprint(categories_bp, url_prefix='/api/categories')
    app.register_blueprint(orders_bp, url_prefix='/api/orders')
    app.register_blueprint(admin_orders_bp, url_prefix='/api/admin')
    app.register_blueprint(cart_bp, url_prefix='/api/cart')
    app.register_blueprint(addresses_bp, url_prefix='/api/addresses')
    app.register_blueprint(reviews_bp, url_prefix='/api/reviews')
    app.register_blueprint(coupons_bp, url_prefix='/api/coupons')
    app.register_blueprint(analytics_bp, url_prefix='/api/analytics')
    app.register_blueprint(revenue_export_bp, url_prefix='/api/analytics')

    @app.errorhandler(400)
    def bad_request(error):
        return jsonify({'error': 'Bad request', 'message': str(error)}), 400

    @app.errorhandler(404)
    def not_found(error):
        return jsonify({'error': 'Not found', 'message': 'Resource not found'}), 404

    @app.errorhandler(405)
    def method_not_allowed(error):
        return jsonify({'error': 'Method not allowed'}), 405

    @app.errorhandler(500)
    def internal_error(error):
        return jsonify({'error': 'Internal server error', 'message': str(error)}), 500

    @app.route('/api/health')
    def health_check():
        ok, msg = check_connection()
        return jsonify({
            'status': 'ok' if ok else 'error',
            'database': msg,
            'version': '1.0.0'
        }), 200 if ok else 503

    @app.route('/api')
    def api_info():
        return jsonify({
            'name': 'TechStore API',
            'version': '1.0.0',
            'endpoints': {
                'auth': '/api/auth',
                'users': '/api/users',
                'products': '/api/products',
                'categories': '/api/categories',
                'orders': '/api/orders',
                'cart': '/api/cart'
            }
        }), 200

    return app


app = create_app()


def migrate_add_token_version():
    """Thêm token_version = 0 cho users chưa có field này."""
    from database import users_collection
    try:
        result = users_collection.update_many(
            {'token_version': {'$exists': False}},
            {'$set': {'token_version': 0}}
        )
        if result.modified_count > 0:
            print(f"Migration: Added token_version to {result.modified_count} existing users")
    except Exception as e:
        print(f"Migration error: {e}")


migrate_add_token_version()


if __name__ == '__main__':
    from database import check_connection
    ok, msg = check_connection()
    if ok:
        print(f"\n✅ MongoDB: {msg}")
    else:
        print(f"\n⚠️  MongoDB: {msg}")
        print("   Backend will start but database operations may fail.\n")

    port = int(os.getenv('PORT', 5001))
    debug = os.getenv('DEBUG', 'True').lower() == 'true'
    print(f"🚀 Starting TechStore API on port {port}")
    print(f"📚 API Docs: http://localhost:{port}/api")
    print(f"❤️  Health:  http://localhost:{port}/api/health\n")
    app.run(debug=debug, port=port, host='0.0.0.0')
