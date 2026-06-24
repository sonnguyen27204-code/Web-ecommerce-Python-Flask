"""Test stock save - qua API thuần (không cần kết nối MongoDB)."""
import requests
import sys

API = "http://localhost:5001/api"

# 1. Login admin
login = requests.post(f"{API}/auth/login", json={
    "email": "admin@predator.com", "password": "admin123"
}, timeout=5)
if not login.ok:
    print(f"Login predator fail ({login.status_code}): {login.text[:200]}")
    login = requests.post(f"{API}/auth/login", json={
        "email": "admin@techstore.com", "password": "admin123"
    }, timeout=5)
    if not login.ok:
        print(f"Login techstore fail ({login.status_code}): {login.text[:200]}")
        sys.exit(1)

token = login.json().get("token") or login.json().get("access_token")
print(f"Login OK. Role: {login.json().get('user',{}).get('role')}")

# 2. Lấy 1 sản phẩm qua API stock
res = requests.get(f"{API}/admin/stock?page=1&limit=1",
    headers={"Authorization": f"Bearer {token}"}, timeout=5)
print(f"\nGET /admin/stock status={res.status_code}")
data = res.json()
if not data.get("products"):
    print("Không có sản phẩm nào trong stock list")
    sys.exit(1)

p = data["products"][0]
pid = p["_id"]
old_stock = p["stock"]
print(f"Sản phẩm test: {p['name'][:60]}")
print(f"Stock TRƯỚC (qua API): {old_stock}")

# 3. Update stock
new_stock = old_stock + 9999  # tăng rõ ràng
put_res = requests.put(f"{API}/admin/stock/{pid}",
    headers={"Authorization": f"Bearer {token}"},
    json={"stock": new_stock}, timeout=5)
print(f"\nPUT /admin/stock/{pid[:8]}... status={put_res.status_code}")
print(f"Response: {put_res.text[:300]}")

# 4. Đọc lại qua API stock
check_res = requests.get(f"{API}/admin/stock?page=1&limit=200",
    headers={"Authorization": f"Bearer {token}"}, timeout=5)
check_data = check_res.json()
after = next((x for x in check_data.get("products", []) if x["_id"] == pid), None)
if after is None:
    print(f"\nKhông tìm thấy lại sản phẩm {pid[:8]}... trong danh sách stock")
    sys.exit(1)
after_stock = after["stock"]
print(f"\nStock SAU (qua API stock list): {after_stock}")

# 5. Kết luận
if after_stock == new_stock:
    print("\nAPI stock list đã phản ánh giá trị mới")
    print("=> Backend đang ghi đúng vào MongoDB (vì list được lấy trực tiếp từ DB).")
else:
    print(f"\n❌ Stock list vẫn là {after_stock}, không khớp {new_stock}")
    sys.exit(1)