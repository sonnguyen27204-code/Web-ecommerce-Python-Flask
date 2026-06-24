"""In-memory cache đơn giản - giảm tải MongoDB cho data ít thay đổi."""
import time
import threading

_cache = {}
_lock = threading.Lock()


def get(key, ttl_seconds=60):
    """Lấy giá trị từ cache. Trả None nếu không có hoặc hết hạn."""
    with _lock:
        item = _cache.get(key)
        if not item:
            return None
        if time.time() - item['ts'] > ttl_seconds:
            _cache.pop(key, None)
            return None
        return item['value']


def set_(key, value):
    """Lưu giá trị vào cache."""
    with _lock:
        _cache[key] = {'value': value, 'ts': time.time()}


def invalidate(key=None):
    """Xóa 1 key (hoặc tất cả nếu không truyền)."""
    with _lock:
        if key is None:
            _cache.clear()
        else:
            _cache.pop(key, None)


def clear():
    """Alias cho invalidate(None)."""
    invalidate()
