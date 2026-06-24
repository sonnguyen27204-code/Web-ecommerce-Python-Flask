"""Inspect data shape trong MongoDB qua API."""
import requests, json

API = "http://localhost:5001/api"

# 1. Categories
r = requests.get(f"{API}/categories", timeout=5)
d = r.json()
cats = d.get("categories", [])
print(f"=== CATEGORIES ({len(cats)} items) ===")
for c in cats[:3]:
    print(f"  _id type={type(c.get('_id')).__name__} val={repr(c.get('_id'))[:50]}")
    print(f"  slug={c.get('slug')}")
    print(f"  keys: {list(c.keys())}")

# 2. Products
r = requests.get(f"{API}/products?limit=1", timeout=5)
d = r.json()
ps = d.get("products", [])
print(f"\n=== PRODUCTS (total={d.get('total')}) ===")
for p in ps[:1]:
    print(f"  _id: {repr(p.get('_id'))[:40]}")
    print(f"  name: {p.get('name')[:50]}")
    print(f"  category_id type={type(p.get('category_id')).__name__} val={repr(p.get('category_id'))[:50]}")
    print(f"  category_slug: {p.get('category_slug')}")
    print(f"  category_name: {p.get('category_name')}")
    print(f"  has 'category' field: {p.get('category')}")
    print(f"  all keys: {list(p.keys())}")

# 3. Test get category by ID (slug) - will it work?
if cats:
    test_id = cats[0].get('_id')
    print(f"\n=== TEST GET CATEGORY BY _id={test_id!r} ===")
    r2 = requests.get(f"{API}/categories/{test_id}", timeout=5)
    print(f"  status={r2.status_code} body={r2.text[:200]}")

# 4. Test get product by slug
r3 = requests.get(f"{API}/products/slug/playstation-5", timeout=5)
print(f"\n=== GET /products/slug/playstation-5 ===")
print(f"  status={r3.status_code} body_len={len(r3.text)}")
if r3.ok:
    p = r3.json().get('product', {})
    print(f"  name={p.get('name')} cat_id={p.get('category_id')!r}")

# 5. Test admin login + order
r = requests.post(f"{API}/auth/login", json={"email": "admin@predator.com", "password": "admin123"}, timeout=5)
if r.ok:
    token = r.json().get("token")
    print(f"\n=== ADMIN LOGIN OK ===")
    r = requests.get(f"{API}/admin/orders?limit=1", headers={"Authorization": f"Bearer {token}"}, timeout=5)
    print(f"  /admin/orders: status={r.status_code} body={r.text[:200]}")
else:
    print(f"\nAdmin login fail: {r.text[:200]}")
