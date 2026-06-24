import re
from bson import ObjectId
from datetime import datetime, timezone
from flask import Blueprint, request, jsonify
from database import products_collection, categories_collection
from utils.auth import token_required, admin_required
from utils.helpers import find_category_by_any_id, normalize_category_id
from utils.cache import get as cache_get, set_ as cache_set, invalidate as cache_invalidate
from utils.logger import get_logger

logger = get_logger(__name__)

products_bp = Blueprint('products', __name__)


def _now():
    """Datetime UTC hiện tại (Python 3.12+ compatible)."""
    return datetime.now(timezone.utc)

def generate_slug(name):
    """Generate URL-friendly slug from product name"""
    slug = re.sub(r'[^\w\s-]', '', name.lower())
    slug = re.sub(r'[\s_-]+', '-', slug)
    slug = re.sub(r'^-+|-+$', '', slug)
    return slug

def serialize_product(product, category=None):
    product['_id'] = str(product['_id'])
    if 'category_id' in product and product['category_id']:
        product['category_id'] = str(product['category_id'])
    if category:
        product['category_name'] = category.get('name', '')
        product['category_slug'] = category.get('slug', '')
        product['category'] = category.get('name', '')
    return product

def serialize_products(products):
    # Pre-load categories cho hiệu năng
    all_categories = list(categories_collection.find())
    cat_map = {}
    for c in all_categories:
        cat_map[str(c['_id'])] = c
        if c.get('slug'):
            cat_map[c['slug']] = c

    result = []
    for p in products:
        cat_id = str(p.get('category_id', ''))
        cat = cat_map.get(cat_id) or cat_map.get(p.get('category_slug', ''))
        result.append(serialize_product(p, cat))
    return result

@products_bp.route('', methods=['GET'])
def get_products():
    page = int(request.args.get('page', 1))
    limit = int(request.args.get('limit', 12))
    skip = (page - 1) * limit
    
    category_id = request.args.get('category_id')
    search = request.args.get('search')
    min_price = request.args.get('min_price', type=float)
    max_price = request.args.get('max_price', type=float)
    sort_by = request.args.get('sort_by', 'created_at')
    sort_order = request.args.get('sort_order', 'desc')
    featured = request.args.get('is_featured')
    
    query = {}

    if category_id:
        # category_id có thể là string slug HOẶC ObjectId hex
        cat = find_category_by_any_id(categories_collection, category_id)
        if cat:
            # Lưu theo cả 2 dạng để khớp với mọi schema seed
            query['$or'] = [
                {'category_id': cat['_id']},
                {'category_id': str(cat['_id'])},
                {'category_slug': cat.get('slug')}
            ]

    if search:
        query['$text'] = {'$search': search}
    
    if min_price is not None or max_price is not None:
        query['price'] = {}
        if min_price is not None:
            query['price']['$gte'] = min_price
        if max_price is not None:
            query['price']['$lte'] = max_price
    
    if featured and featured.lower() == 'true':
        query['is_featured'] = True
    
    sort_direction = -1 if sort_order == 'desc' else 1
    sort_options = {
        'created_at': [('created_at', sort_direction)],
        'price': [('price', sort_direction)],
        'name': [('name', sort_direction)],
        'stock': [('stock', sort_direction)]
    }
    sort_fields = sort_options.get(sort_by, [('created_at', -1)])
    
    products = list(products_collection.find(query).sort(sort_fields).skip(skip).limit(limit))
    total = products_collection.count_documents(query)

    serialized = serialize_products(products)

    return jsonify({
        'products': serialized,
        'total': total,
        'page': page,
        'limit': limit,
        'pages': (total + limit - 1) // limit if total > 0 else 0
    }), 200

@products_bp.route('/<product_id>', methods=['GET'])
def get_product(product_id):
    try:
        product = products_collection.find_one({'_id': ObjectId(product_id)})
    except:
        product = products_collection.find_one({'_id': product_id})

    if not product:
        return jsonify({'error': 'Product not found'}), 404

    cat = None
    if product.get('category_id'):
        cat = find_category_by_any_id(categories_collection, str(product['category_id']))

    return jsonify({'product': serialize_product(product, cat)}), 200

@products_bp.route('/slug/<slug>', methods=['GET'])
def get_product_by_slug(slug):
    product = products_collection.find_one({'slug': slug})

    if not product:
        return jsonify({'error': 'Product not found'}), 404

    cat = None
    if product.get('category_id'):
        cat = find_category_by_any_id(categories_collection, str(product['category_id']))

    return jsonify({'product': serialize_product(product, cat)}), 200

@products_bp.route('/featured', methods=['GET'])
def get_featured_products():
    products = list(products_collection.find({'is_featured': True}).limit(8))
    serialized = serialize_products(products)
    return jsonify({'products': serialized}), 200

@products_bp.route('/new-arrivals', methods=['GET'])
def get_new_arrivals():
    products = list(products_collection.find().sort('created_at', -1).limit(8))
    serialized = serialize_products(products)
    return jsonify({'products': serialized}), 200

@products_bp.route('/', methods=['POST'])
@admin_required
def create_product(current_user):
    data = request.get_json()
    
    required_fields = ['name', 'price', 'category_id']
    for field in required_fields:
        if not data.get(field):
            return jsonify({'error': f'{field} is required'}), 400
    
# Check if category exists
    category = find_category_by_any_id(categories_collection, data['category_id'])

    if not category:
        return jsonify({'error': 'Category not found'}), 404

    # Generate unique slug
    base_slug = generate_slug(data['name'])
    slug = base_slug
    counter = 1
    while products_collection.find_one({'slug': slug}):
        slug = f"{base_slug}-{counter}"
        counter += 1

    new_product = {
        'name': data['name'],
        'slug': slug,
        'description': data.get('description', ''),
        'price': float(data['price']),
        'original_price': float(data.get('original_price', data['price'])),
        'category_id': category['_id'],  # Lưu đúng kiểu _id hiện có (ObjectId hoặc string slug)
        'category_slug': category.get('slug', ''),
        'category_name': category.get('name', ''),
        'images': data.get('images', []),
        'stock': int(data.get('stock', 0)),
        'is_featured': data.get('is_featured', False),
        'brand': data.get('brand', ''),
        'specifications': data.get('specifications', {}),
        'created_at': _now(),
        'updated_at': _now(),
        'created_by': current_user['_id']
    }

    result = products_collection.insert_one(new_product)
    new_product['_id'] = result.inserted_id
    logger.info(f"Product created: {slug} (id={result.inserted_id})")

    return jsonify({
        'message': 'Product created successfully',
        'product': serialize_product(new_product, category)
    }), 201

@products_bp.route('/<product_id>', methods=['PUT'])
@admin_required
def update_product(current_user, product_id):
    try:
        product = products_collection.find_one({'_id': ObjectId(product_id)})
    except:
        try:
            product = products_collection.find_one({'_id': product_id})
        except:
            return jsonify({'error': 'Invalid product ID'}), 400

    if not product:
        return jsonify({'error': 'Product not found'}), 404

    real_id = product['_id']
    data = request.get_json()

    if 'category_id' in data:
        category = find_category_by_any_id(categories_collection, data['category_id'])
        if not category:
            return jsonify({'error': 'Category not found'}), 404
        data['category_id'] = category['_id']
        data['category_name'] = category.get('name', '')
        data['category_slug'] = category.get('slug', '')

    allowed_fields = [
        'name', 'description', 'price', 'original_price',
        'category_id', 'category_name', 'category_slug', 'images', 'stock',
        'is_featured', 'brand', 'specifications'
    ]

    update_data = {}
    for field in allowed_fields:
        if field in data:
            update_data[field] = data[field]

    if 'name' in update_data and update_data['name'] != product.get('name'):
        new_slug = generate_slug(update_data['name'])
        counter = 1
        while products_collection.find_one({'slug': new_slug, '_id': {'$ne': real_id}}):
            new_slug = f"{generate_slug(update_data['name'])}-{counter}"
            counter += 1
        update_data['slug'] = new_slug

    update_data['updated_at'] = _now()

    products_collection.update_one(
        {'_id': real_id},
        {'$set': update_data}
    )

    updated_product = products_collection.find_one({'_id': real_id})
    logger.info(f"Product updated: id={real_id}")

    cat = None
    if updated_product.get('category_id'):
        cat = find_category_by_any_id(categories_collection, str(updated_product['category_id']))

    return jsonify({
        'message': 'Product updated successfully',
        'product': serialize_product(updated_product, cat)
    }), 200

@products_bp.route('/<product_id>', methods=['DELETE'])
@admin_required
def delete_product(current_user, product_id):
    try:
        result = products_collection.delete_one({'_id': ObjectId(product_id)})
    except:
        return jsonify({'error': 'Invalid product ID'}), 400
    
    if result.deleted_count == 0:
        return jsonify({'error': 'Product not found'}), 404
    
    return jsonify({'message': 'Product deleted successfully'}), 200

@products_bp.route('/bulk', methods=['POST'])
@admin_required
def bulk_create_products(current_user):
    data = request.get_json()
    products = data.get('products', [])
    
    if not products:
        return jsonify({'error': 'No products provided'}), 400
    
    created_products = []
    errors = []
    
    for i, product_data in enumerate(products):
        try:
            category = categories_collection.find_one({'_id': ObjectId(product_data['category_id'])})
            if not category:
                errors.append({'index': i, 'error': 'Category not found'})
                continue
            
            base_slug = generate_slug(product_data['name'])
            slug = base_slug
            counter = 1
            while products_collection.find_one({'slug': slug}):
                slug = f"{base_slug}-{counter}"
                counter += 1
            
            new_product = {
                'name': product_data['name'],
                'slug': slug,
                'description': product_data.get('description', ''),
                'price': float(product_data['price']),
                'original_price': float(product_data.get('original_price', product_data['price'])),
                'category_id': ObjectId(product_data['category_id']),
                'category_name': category.get('name', ''),
                'images': product_data.get('images', []),
                'stock': int(product_data.get('stock', 0)),
                'is_featured': product_data.get('is_featured', False),
                'brand': product_data.get('brand', ''),
                'specifications': product_data.get('specifications', {}),
                'created_at': datetime.utcnow(),
                'updated_at': datetime.utcnow(),
                'created_by': current_user['_id']
            }
            
            result = products_collection.insert_one(new_product)
            new_product['_id'] = result.inserted_id
            created_products.append(serialize_product(new_product, category))
            
        except Exception as e:
            errors.append({'index': i, 'error': str(e)})
    
    return jsonify({
        'message': f'{len(created_products)} products created',
        'products': created_products,
        'errors': errors
    }), 201 if created_products else 400
