# TechStore Backend API

Backend API cho ứng dụng TechStore - Laptop & Gaming Gear Store.

## Tech Stack

- **Language**: Python 3.10+
- **Framework**: Flask
- **Database**: MongoDB
- **Authentication**: JWT + bcrypt
- **Validation**: Marshmallow

## Quick Start

### 1. Setup Environment

```bash
cd backend

# Create virtual environment
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Copy environment file (if not exists)
cp .env.example .env
```

### 2. Start MongoDB

```bash
# Using Docker
docker run -d -p 27017:27017 --name mongodb mongo:latest

# Or use local MongoDB
mongod --dbpath /path/to/data
```

### 3. Initialize Database & Seed Data

```bash
python seed.py
```

This will create:
- 7 Categories (Laptop, Gaming PC, Smartphone, Tablet, Audio, Gaming Gear, Accessories)
- 12 Sample Products
- Admin user (email: admin@techstore.com, password: admin123)
- Test user (email: test@techstore.com, password: user123)

### 4. Run Server

```bash
python app.py
```

Server chạy tại `http://localhost:5000`

---

## API Endpoints

### Authentication (`/api/auth`)

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/register` | Register new user | Public |
| POST | `/login` | Login user | Public |
| GET | `/me` | Get current user | User |
| POST | `/refresh` | Refresh JWT token | User |

### Users (`/api/users`)

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/` | Get all users | Admin |
| GET | `/stats` | Get user statistics | Admin |
| GET | `/profile` | Get own profile | User |
| PUT | `/profile` | Update own profile | User |
| PUT | `/password` | Change password | User |
| PUT | `/:id` | Update user | Admin |
| DELETE | `/:id` | Delete user | Admin |

### Products (`/api/products`)

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/` | Get all products (with filters) | Public |
| GET | `/featured` | Get featured products | Public |
| GET | `/new-arrivals` | Get new arrivals | Public |
| GET | `/<id>` | Get product by ID | Public |
| GET | `/slug/<slug>` | Get product by slug | Public |
| POST | `/` | Create product | Admin |
| PUT | `/<id>` | Update product | Admin |
| DELETE | `/<id>` | Delete product | Admin |
| POST | `/bulk` | Bulk create products | Admin |

#### Product Filters (GET /)
- `?page=1&limit=12` - Pagination
- `?category_id=xxx` - Filter by category
- `?search=laptop` - Search by name/description
- `?min_price=10000000&max_price=50000000` - Filter by price
- `?sort_by=price&sort_order=asc` - Sort (created_at, price, name, stock)
- `?featured=true` - Only featured products

### Categories (`/api/categories`)

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/` | Get all categories | Public |
| GET | `/tree` | Get category tree (hierarchical) | Public |
| GET | `/all` | Get all with product count | Public |
| GET | `/<id>` | Get category by ID | Public |
| GET | `/slug/<slug>` | Get category by slug | Public |
| POST | `/` | Create category | Admin |
| PUT | `/<id>` | Update category | Admin |
| DELETE | `/<id>` | Delete category | Admin |

### Orders (`/api/orders`)

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/` | Get all orders | Admin |
| GET | `/my-orders` | Get my orders | User |
| GET | `/:id` | Get order by ID | User/Admin |
| POST | `/` | Create new order | User |
| PUT | `/:id/status` | Update order status | Admin |
| PUT | `/:id/payment` | Update payment status | Admin |
| PUT | `/:id/cancel` | Cancel order | User |
| GET | `/stats` | Get order statistics | Admin |
| GET | `/revenue` | Get revenue data | Admin |

#### Order Status Flow
```
pending → confirmed → processing → shipped → delivered
     ↓
  cancelled
```

#### Payment Status
- `unpaid` - Chưa thanh toán
- `paid` - Đã thanh toán
- `refunded` - Đã hoàn tiền
- `failed` - Thanh toán thất bại

---

## Testing API

```bash
# Health check
curl http://localhost:5000/api/health

# Login as admin
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "admin@techstore.com", "password": "admin123"}'

# Get products
curl http://localhost:5000/api/products

# Get categories
curl http://localhost:5000/api/categories

# Get orders (with admin token)
curl http://localhost:5000/api/orders \
  -H "Authorization: Bearer YOUR_TOKEN"

# Create order (with user token)
curl -X POST http://localhost:5000/api/orders \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer USER_TOKEN" \
  -d '{
    "products": [{"product_id": "xxx", "quantity": 1}],
    "shipping_info": {"full_name": "John", "phone": "0123456789", "address": "123 Main St"}
  }'
```

---

## Project Structure

```
backend/
├── app.py              # Main application
├── database.py         # MongoDB connection
├── seed.py             # Seed data script
├── requirements.txt    # Dependencies
├── .env                # Environment variables
├── .env.example        # Environment template
├── routes/
│   ├── auth.py         # Authentication routes
│   ├── users.py        # User management routes
│   ├── products.py     # Product management routes
│   ├── categories.py   # Category management routes
│   └── orders.py       # Order management routes
└── utils/
    ├── auth.py         # Auth decorators
    └── validators.py   # Marshmallow schemas
```

---

## Default Users

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@techstore.com | admin123 |
| User | test@techstore.com | user123 |

---

## Make Admin User

```javascript
// Connect to MongoDB
db.users.updateOne(
  { "email": "user@example.com" },
  { "$set": { "role": "admin" } }
)
```
