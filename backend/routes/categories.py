import re
from bson import ObjectId
from datetime import datetime, timezone
from flask import Blueprint, request, jsonify
from database import categories_collection, products_collection
from utils.auth import admin_required
from utils.helpers import find_category_by_any_id, to_object_id
from utils.cache import get as cache_get, set_ as cache_set, invalidate as cache_invalidate
from utils.logger import get_logger

logger = get_logger(__name__)

categories_bp = Blueprint('categories', __name__)

CACHE_KEY_CATEGORIES = 'categories:all'
CACHE_TTL = 60  # giây


def _now():
    """Datetime UTC hiện tại (Python 3.12+ compatible)."""
    return datetime.now(timezone.utc)


def generate_slug(name):
    """Generate URL-friendly slug from category name"""
    slug = re.sub(r'[^\w\s-]', '', name.lower())
    slug = re.sub(r'[\s_-]+', '-', slug)
    slug = slug.strip('-')
    return slug


def serialize_category(category):
    category['_id'] = str(category['_id'])
    if category.get('parent_id') is not None:
        category['parent_id'] = str(category['parent_id'])
    return category


def serialize_categories(categories):
    return [serialize_category(c) for c in categories]


def get_product_count(cat):
    """Đếm products theo category, chấp nhận cả ObjectId và string slug."""
    cat_id = cat['_id']
    return products_collection.count_documents(
        {'$or': [
            {'category_id': cat_id},
            {'category_id': str(cat_id)},
            {'category_slug': cat.get('slug')}
        ]}
    )


@categories_bp.route('', methods=['GET'])
def get_categories():
    parent_id = request.args.get('parent_id')

    # Cache chỉ áp dụng cho "tất cả root categories" — query phổ biến nhất
    if not parent_id or parent_id == 'null':
        cached = cache_get(CACHE_KEY_CATEGORIES, CACHE_TTL)
        if cached is not None:
            return jsonify({'categories': cached}), 200

        categories = list(categories_collection.find({'parent_id': None}).sort('name', 1))
        serialized = serialize_categories(categories)
        cache_set(CACHE_KEY_CATEGORIES, serialized)
        return jsonify({'categories': serialized}), 200

    # Query cụ thể — không cache
    query = {}
    if parent_id == 'null' or parent_id is None:
        query['parent_id'] = None
    else:
        oid = to_object_id(parent_id)
        if oid:
            query['parent_id'] = oid
        else:
            query['parent_id'] = parent_id

    categories = list(categories_collection.find(query).sort('name', 1))
    return jsonify({'categories': serialize_categories(categories)}), 200


@categories_bp.route('/<category_id>', methods=['GET'])
def get_category(category_id):
    category = find_category_by_any_id(categories_collection, category_id)
    if not category:
        return jsonify({'error': 'Category not found'}), 404

    category['product_count'] = get_product_count(category)
    return jsonify({'category': serialize_category(category)}), 200


@categories_bp.route('/slug/<slug>', methods=['GET'])
def get_category_by_slug(slug):
    category = categories_collection.find_one({'slug': slug})
    if not category:
        return jsonify({'error': 'Category not found'}), 404

    category['product_count'] = get_product_count(category)
    return jsonify({'category': serialize_category(category)}), 200


@categories_bp.route('/', methods=['POST'])
@admin_required
def create_category(current_user):
    data = request.get_json()
    if not data.get('name'):
        return jsonify({'error': 'Category name is required'}), 400

    base_slug = generate_slug(data['name'])
    slug = base_slug
    counter = 1
    while categories_collection.find_one({'slug': slug}):
        slug = f"{base_slug}-{counter}"
        counter += 1

    parent_id = None
    if data.get('parent_id'):
        parent = find_category_by_any_id(categories_collection, data['parent_id'])
        if not parent:
            return jsonify({'error': 'Invalid parent category ID'}), 400
        parent_id = parent['_id']

    new_category = {
        'name': data['name'],
        'slug': slug,
        'description': data.get('description', ''),
        'parent_id': parent_id,
        'image': data.get('image', ''),
        'icon': data.get('icon', ''),
        'color': data.get('color', '#6366f1'),
        'is_active': data.get('is_active', True),
        'order': int(data.get('order', 0)),
        'created_at': _now(),
        'updated_at': _now(),
        'created_by': current_user['_id']
    }

    result = categories_collection.insert_one(new_category)
    new_category['_id'] = result.inserted_id

    cache_invalidate(CACHE_KEY_CATEGORIES)
    logger.info(f"Category created: {slug} (id={result.inserted_id})")

    return jsonify({
        'message': 'Category created successfully',
        'category': serialize_category(new_category)
    }), 201


@categories_bp.route('/<category_id>', methods=['PUT'])
@admin_required
def update_category(current_user, category_id):
    category = find_category_by_any_id(categories_collection, category_id)
    if not category:
        return jsonify({'error': 'Category not found'}), 404

    real_id = category['_id']
    data = request.get_json()

    if 'parent_id' in data:
        if data['parent_id'] is None:
            data['parent_id'] = None
        elif data['parent_id'] == str(real_id):
            return jsonify({'error': 'Category cannot be its own parent'}), 400
        else:
            parent = find_category_by_any_id(categories_collection, data['parent_id'])
            if parent:
                data['parent_id'] = parent['_id']
            else:
                data.pop('parent_id', None)

    allowed_fields = [
        'name', 'description', 'parent_id', 'image',
        'icon', 'color', 'is_active', 'order'
    ]

    update_data = {}
    for field in allowed_fields:
        if field in data:
            update_data[field] = data[field]

    if 'name' in update_data and update_data['name'] != category.get('name'):
        new_slug = generate_slug(update_data['name'])
        counter = 1
        while categories_collection.find_one({'slug': new_slug, '_id': {'$ne': real_id}}):
            new_slug = f"{generate_slug(update_data['name'])}-{counter}"
            counter += 1
        update_data['slug'] = new_slug

    update_data['updated_at'] = _now()

    categories_collection.update_one({'_id': real_id}, {'$set': update_data})
    cache_invalidate(CACHE_KEY_CATEGORIES)

    updated_category = categories_collection.find_one({'_id': real_id})
    logger.info(f"Category updated: id={real_id}")

    return jsonify({
        'message': 'Category updated successfully',
        'category': serialize_category(updated_category)
    }), 200


@categories_bp.route('/<category_id>', methods=['DELETE'])
@admin_required
def delete_category(current_user, category_id):
    category = find_category_by_any_id(categories_collection, category_id)
    if not category:
        return jsonify({'error': 'Category not found'}), 404

    real_id = category['_id']

    has_children = categories_collection.find_one(
        {'$or': [{'parent_id': real_id}, {'parent_id': str(real_id)}]}
    )
    if has_children:
        return jsonify({'error': 'Cannot delete category with subcategories'}), 400

    product_count = get_product_count(category)
    if product_count > 0:
        return jsonify({
            'error': f'Cannot delete category with {product_count} products. Move or delete products first.'
        }), 400

    result = categories_collection.delete_one({'_id': real_id})
    if result.deleted_count == 0:
        return jsonify({'error': 'Category not found'}), 404

    cache_invalidate(CACHE_KEY_CATEGORIES)
    logger.info(f"Category deleted: id={real_id}")

    return jsonify({'message': 'Category deleted successfully'}), 200


@categories_bp.route('/tree', methods=['GET'])
def get_category_tree():
    """Get hierarchical category tree"""
    cached = cache_get('categories:tree', CACHE_TTL)
    if cached is not None:
        return jsonify({'categories': cached}), 200

    categories = list(categories_collection.find().sort('order', 1))

    def build_tree(parent_id=None):
        tree = []
        for cat in categories:
            if cat.get('parent_id') == parent_id:
                cat_data = serialize_category(cat)
                cat_data['children'] = build_tree(cat['_id'])
                cat_data['product_count'] = get_product_count(cat)
                tree.append(cat_data)
        return tree

    tree = build_tree(None)
    cache_set('categories:tree', tree)

    return jsonify({'categories': tree}), 200


@categories_bp.route('/all', methods=['GET'])
def get_all_categories():
    """Get all categories in flat list with metadata"""
    categories = list(categories_collection.find().sort('order', 1))

    for cat in categories:
        cat['product_count'] = get_product_count(cat)

    return jsonify({'categories': serialize_categories(categories)}), 200
