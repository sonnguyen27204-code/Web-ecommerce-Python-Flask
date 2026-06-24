"""Logger chuẩn cho toàn bộ backend."""
import logging
import sys

# Cấu hình logger root
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s [%(levelname)s] %(name)s: %(message)s',
    datefmt='%Y-%m-%d %H:%M:%S',
    stream=sys.stdout
)

# Tắt log thừa từ pymongo / werkzeug
logging.getLogger('pymongo').setLevel(logging.WARNING)
logging.getLogger('werkzeug').setLevel(logging.WARNING)


def get_logger(name):
    """Trả về logger cho module."""
    return logging.getLogger(name)
