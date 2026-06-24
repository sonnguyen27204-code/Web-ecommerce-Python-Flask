"""Test: cập nhật stock qua backend endpoint có lưu vào MongoDB không."""
import requests
from database import products_collection

API = "http://localhost:5001/api"

# Lấy 1 sản phẩm bất kỳ
prod = products_collection.find_one()
if not prod:
    print("DB rỗng - không test được")
    exit()
pid = str(prod["_id"])
old_stock = prod.get("stock", 0)
print(f"Sản phẩm test: {prod['name'][:50]}")
print(f"Stock trong DB TRƯỚC: {old_stock}")

# Đăng nhập admin
login = requests.post(f"{API}/auth/login", json={
    "email": "admin@predator.com", "password": "admin123"
})
if not login.ok:
    print(f"Login thất bại ({login.status_code}): {login.text[:200]}")
    print("Thử tài khoản admin khác...")
    # fallback
    login = requests.post(f"{API}/auth/login", json={
        "email": "admin@techstore.com", "password": "admin123"
    })
    if not login.ok:
        print(f"Login vẫn fail: {login.text[:200]}")
        exit()
token = login.json().get("token") or login.json().get("access_token")
print(f"Login OK, token: {token[:30]}...")

# Update stock qua API
new_stock = old_stock + 99
res = requests.put(f"{API}/admin/stock/{pid}",
    headers={"Authorization": f"Bearer {token}"},
    json={"stock": new_stock})
print(f"\nPUT /admin/stock/{pid[:8]}... status={res.status_code}")
print(f"Response: {res.text[:200]}")

# Đọc lại từ MongoDB
after = products_collection.find_one({"_id": prod["_id"]})
print(f"\nStock trong DB SAU: {after.get('stock', 0)}")
if after.get("stock") == new_stock:
    print("✅ MongoDB ĐÃ NHẬN cập nhật!")
else:
    print("❌ MongoDB KHÔNG nhận - có vấn đề")