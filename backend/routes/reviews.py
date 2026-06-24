from bson import ObjectId
from datetime import datetime, timezone
from flask import Blueprint, request, jsonify
from database import reviews_collection, products_collection, users_collection
from utils.auth import token_required, admin_required

reviews_bp = Blueprint('reviews', __name__)


def serialize_review(review):
    review['_id'] = str(review['_id'])
    if 'product_id' in review and isinstance(review['product_id'], ObjectId):
        review['product_id'] = str(review['product_id'])
    if 'user_id' in review and isinstance(review['user_id'], ObjectId):
        review['user_id'] = str(review['user_id'])
    if 'order_id' in review and isinstance(review['order_id'], ObjectId):
        review['order_id'] = str(review['order_id'])
    return review


# === USER ROUTES ===

@reviews_bp.route('', methods=['GET'])
def get_reviews():
    product_id = request.args.get('product_id')
    page = int(request.args.get('page', 1))
    limit = int(request.args.get('limit', 10))
    skip = (page - 1) * limit

    query = {}
    if product_id:
        try:
            query['product_id'] = ObjectId(product_id)
        except:
            return jsonify({'error': 'Invalid product ID'}), 400

    # Only show approved reviews to public
    query['is_approved'] = True

    reviews = list(reviews_collection.find(query).sort('created_at', -1).skip(skip).limit(limit))
    total = reviews_collection.count_documents(query)

    # Enrich with user & product info
    enriched = []
    for r in reviews:
        r = serialize_review(r)
        # Get user name
        try:
            user = users_collection.find_one({'_id': ObjectId(r['user_id'])})
            if user:
                r['user_name'] = user.get('full_name') or user.get('username', 'Khách hàng')
                r['user_avatar'] = user.get('avatar', '')
        except:
            r['user_name'] = 'Khách hàng'

        # Get product name
        try:
            product = products_collection.find_one({'_id': ObjectId(r['product_id'])})
            if product:
                r['product_name'] = product.get('name', '')
                r['product_image'] = product['images'][0] if product.get('images') else ''
        except:
            pass

        enriched.append(r)

    # Calculate rating stats (approved only)
    rating_stats = {}
    for star in range(1, 6):
        count = reviews_collection.count_documents({**query, 'rating': star})
        rating_stats[star] = count

    return jsonify({
        'reviews': enriched,
        'total': total,
        'page': page,
        'limit': limit,
        'pages': (total + limit - 1) // limit if total > 0 else 0,
        'rating_stats': rating_stats
    }), 200


@reviews_bp.route('', methods=['POST'])
@token_required
def create_review(current_user):
    data = request.get_json()

    product_id = data.get('product_id')
    if not product_id:
        return jsonify({'error': 'product_id is required'}), 400

    rating = int(data.get('rating', 0))
    if rating < 1 or rating > 5:
        return jsonify({'error': 'Rating must be between 1 and 5'}), 400

    comment = data.get('comment', '')

    # If user already reviewed this product → update the existing review
    existing = reviews_collection.find_one({
        'user_id': ObjectId(current_user['_id']),
        'product_id': ObjectId(product_id)
    })
    if existing:
        reviews_collection.update_one(
            {'_id': existing['_id']},
            {'$set': {
                'rating': rating,
                'comment': comment,
                'updated_at': datetime.now(timezone.utc)
            }}
        )
        existing['rating'] = rating
        existing['comment'] = comment
        _update_product_rating(product_id)
        return jsonify({
            'message': 'Cập nhật đánh giá thành công',
            'review': serialize_review(existing)
        }), 200

    new_review = {
        'user_id': ObjectId(current_user['_id']),
        'product_id': ObjectId(product_id),
        'order_id': ObjectId(data['order_id']) if data.get('order_id') else None,
        'rating': rating,
        'comment': comment,
        'is_verified': True,
        'is_approved': True,
        'created_at': datetime.now(timezone.utc),
        'updated_at': datetime.now(timezone.utc)
    }

    result = reviews_collection.insert_one(new_review)
    new_review['_id'] = result.inserted_id

    # Update product average rating
    _update_product_rating(product_id)

    return jsonify({
        'message': 'Review created successfully',
        'review': serialize_review(new_review)
    }), 201


@reviews_bp.route('/<review_id>', methods=['DELETE'])
@token_required
def delete_review(current_user, review_id):
    try:
        review = reviews_collection.find_one({'_id': ObjectId(review_id)})
    except:
        return jsonify({'error': 'Invalid review ID'}), 400

    if not review:
        return jsonify({'error': 'Review not found'}), 404

    if str(review['user_id']) != str(current_user['_id']) and current_user.get('role') != 'admin':
        return jsonify({'error': 'Unauthorized'}), 403

    reviews_collection.delete_one({'_id': ObjectId(review_id)})
    _update_product_rating(str(review['product_id']))

    return jsonify({'message': 'Review deleted successfully'}), 200


# === ADMIN ROUTES ===

@reviews_bp.route('/admin/all', methods=['GET'])
@admin_required
def get_all_reviews_admin(current_user):
    page = int(request.args.get('page', 1))
    limit = int(request.args.get('limit', 20))
    skip = (page - 1) * limit
    is_approved = request.args.get('is_approved')
    rating = request.args.get('rating')

    query = {}
    if is_approved is not None:
        query['is_approved'] = is_approved.lower() == 'true'
    if rating:
        query['rating'] = int(rating)

    reviews = list(reviews_collection.find(query).sort('created_at', -1).skip(skip).limit(limit))
    total = reviews_collection.count_documents(query)

    enriched = []
    for r in reviews:
        r = serialize_review(r)
        try:
            user = users_collection.find_one({'_id': ObjectId(r['user_id'])})
            if user:
                r['user_name'] = user.get('full_name') or user.get('username', 'Khách hàng')
                r['user_email'] = user.get('email', '')
        except:
            r['user_name'] = 'Khách hàng'
        try:
            product = products_collection.find_one({'_id': ObjectId(r['product_id'])})
            if product:
                r['product_name'] = product.get('name', '')
        except:
            pass
        enriched.append(r)

    return jsonify({
        'reviews': enriched,
        'total': total,
        'page': page,
        'limit': limit,
        'pages': (total + limit - 1) // limit if total > 0 else 0
    }), 200


@reviews_bp.route('/admin/<review_id>/approve', methods=['PUT'])
@admin_required
def approve_review(current_user, review_id):
    try:
        review = reviews_collection.find_one({'_id': ObjectId(review_id)})
    except:
        return jsonify({'error': 'Invalid review ID'}), 400

    if not review:
        return jsonify({'error': 'Review not found'}), 404

    reviews_collection.update_one(
        {'_id': ObjectId(review_id)},
        {'$set': {'is_approved': True, 'updated_at': datetime.now(timezone.utc)}}
    )

    return jsonify({'message': 'Review approved successfully'}), 200


@reviews_bp.route('/admin/<review_id>/reject', methods=['PUT'])
@admin_required
def reject_review(current_user, review_id):
    try:
        review = reviews_collection.find_one({'_id': ObjectId(review_id)})
    except:
        return jsonify({'error': 'Invalid review ID'}), 400

    if not review:
        return jsonify({'error': 'Review not found'}), 404

    reviews_collection.update_one(
        {'_id': ObjectId(review_id)},
        {'$set': {'is_approved': False, 'updated_at': datetime.now(timezone.utc)}}
    )

    return jsonify({'message': 'Review rejected successfully'}), 200


@reviews_bp.route('/admin/<review_id>', methods=['DELETE'])
@admin_required
def admin_delete_review(current_user, review_id):
    try:
        review = reviews_collection.find_one({'_id': ObjectId(review_id)})
    except:
        return jsonify({'error': 'Invalid review ID'}), 400

    if not review:
        return jsonify({'error': 'Review not found'}), 404

    product_id = str(review['product_id'])
    reviews_collection.delete_one({'_id': ObjectId(review_id)})
    _update_product_rating(product_id)

    return jsonify({'message': 'Review deleted successfully'}), 200


@reviews_bp.route('/admin/stats', methods=['GET'])
@admin_required
def get_review_stats(current_user):
    total = reviews_collection.count_documents({})
    pending = reviews_collection.count_documents({'is_approved': False})
    approved = reviews_collection.count_documents({'is_approved': True})
    verified = reviews_collection.count_documents({'is_verified': True})

    ratings = {}
    for star in range(1, 6):
        ratings[star] = reviews_collection.count_documents({'rating': star})

    return jsonify({
        'total': total,
        'pending': pending,
        'approved': approved,
        'verified': verified,
        'ratings': ratings
    }), 200


def _update_product_rating(product_id):
    try:
        pipeline = [
            {'$match': {'product_id': ObjectId(product_id), 'is_approved': True}},
            {'$group': {
                '_id': None,
                'avg_rating': {'$avg': '$rating'},
                'count': {'$sum': 1}
            }}
        ]
        result = list(reviews_collection.aggregate(pipeline))
        if result:
            products_collection.update_one(
                {'_id': ObjectId(product_id)},
                {'$set': {
                    'avg_rating': round(result[0]['avg_rating'], 1),
                    'review_count': result[0]['count']
                }}
            )
    except:
        pass
