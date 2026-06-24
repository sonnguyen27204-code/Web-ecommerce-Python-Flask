"""Helper functions chung cho các routes."""
from bson import ObjectId
from bson.errors import InvalidId


def to_object_id(value):
    """Convert string sang ObjectId an toàn. Trả về None nếu invalid."""
    if value is None:
        return None
    if isinstance(value, ObjectId):
        return value
    if not isinstance(value, str):
        return None
    try:
        return ObjectId(value)
    except (InvalidId, TypeError):
        return None


def find_category_by_any_id(categories_collection, value):
    """Tìm category theo _id (ObjectId hoặc string slug) hoặc slug.

    Hỗ trợ cả 2 schema:
    - categories có _id = ObjectId (sinh tự động bởi MongoDB)
    - categories có _id = string slug (do add_products.py set)
    """
    if not value:
        return None

    # Thử ObjectId trước
    oid = to_object_id(value)
    if oid:
        cat = categories_collection.find_one({'_id': oid})
        if cat:
            return cat

    # Fallback: thử string _id (slug)
    if isinstance(value, str):
        cat = categories_collection.find_one({'_id': value})
        if cat:
            return cat
        # Cuối cùng: thử field slug
        cat = categories_collection.find_one({'slug': value})
        if cat:
            return cat
    return None


def normalize_category_id(categories_collection, value):
    """Trả về giá trị _id thực sự dùng để lưu vào product.category_id.

    Nếu user gửi slug, trả về slug (để match với schema add_products.py).
    Nếu user gửi ObjectId hex, trả về ObjectId.
    """
    if not value:
        return None

    cat = find_category_by_any_id(categories_collection, value)
    if not cat:
        return None

    # Trả về đúng kiểu _id đang lưu trong DB
    return cat['_id']
