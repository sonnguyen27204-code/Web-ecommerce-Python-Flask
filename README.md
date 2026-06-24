# TechStore - Cửa hàng công nghệ

Một ứng dụng web thương mại điện tử hiện đại dành cho cửa hàng công nghệ (Laptop & Gaming Gear).

## Cấu trúc dự án

```
frontend-ecom/
├── frontend/              # React + Vite Frontend
│   ├── src/              # Components, pages, store
│   ├── public/           # Static assets
│   ├── package.json      # Dependencies
│   └── vite.config.js    # Vite configuration
│
└── backend/              # Flask + MongoDB Backend
    ├── routes/           # API endpoints
    ├── utils/            # Auth helpers
    ├── app.py            # Main app
    ├── database.py       # MongoDB connection
    └── requirements.txt  # Python dependencies
```

---

## Frontend

### Tech Stack
- **Framework**: React 18 + Vite
- **State Management**: Redux Toolkit
- **Routing**: React Router v6
- **HTTP Client**: Axios
- **UI**: Swiper.js, Chart.js, React Icons

### Chạy Frontend

```bash
cd frontend

# Cài đặt dependencies
npm install

# Chạy development server
npm run dev

# Build production
npm run build
```

### Cấu trúc Frontend

```
frontend/src/
├── components/           # Reusable components
├── pages/               # Page components
├── store/               # Redux store & slices
├── services/            # API services
├── data/                # Mock data
└── App.jsx              # Router setup
```

---

## Backend

### Tech Stack
- **Framework**: Flask (Python)
- **Database**: MongoDB
- **Authentication**: JWT + bcrypt
- **API**: RESTful JSON

### Chạy Backend

```bash
cd backend

# Tạo virtual environment
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate

# Cài dependencies
pip install -r requirements.txt

# Khởi tạo MongoDB indexes
python database.py

# Chạy server
python app.py
```

Server chạy tại: `http://localhost:5000`

### API Endpoints

| Module | Method | Endpoint | Mô tả | Auth |
|--------|--------|----------|--------|------|
| **Auth** | POST | `/api/auth/register` | Đăng ký | Public |
| | POST | `/api/auth/login` | Đăng nhập | Public |
| | GET | `/api/auth/me` | Thông tin user hiện tại | User |
| **Products** | GET | `/api/products` | Danh sách sản phẩm | Public |
| | GET | `/api/products/featured` | Sản phẩm nổi bật | Public |
| | POST | `/api/products` | Tạo sản phẩm | Admin |
| | PUT | `/api/products/:id` | Cập nhật | Admin |
| | DELETE | `/api/products/:id` | Xóa | Admin |
| **Categories** | GET | `/api/categories` | Danh mục | Public |
| | GET | `/api/categories/tree` | Cây danh mục | Public |
| | POST | `/api/categories` | Tạo danh mục | Admin |
| | PUT | `/api/categories/:id` | Cập nhật | Admin |
| | DELETE | `/api/categories/:id` | Xóa | Admin |
| **Users** | GET | `/api/users/` | Danh sách users | Admin |
| | PUT | `/api/users/profile` | Cập nhật profile | User |
| | PUT | `/api/users/password` | Đổi mật khẩu | User |

---

## Phân công công việc

| Dev | Nhiệm vụ |
|-----|----------|
| **Dev 1** | Backend: Auth, User Management, Product CRUD, Category CRUD |
| **Dev 2** | Frontend: UI pages, Components, API integration |

---

## Tính năng

### Người dùng
- Trang chủ với sản phẩm nổi bật
- Danh sách sản phẩm (lọc, tìm kiếm, phân trang)
- Chi tiết sản phẩm
- Giỏ hàng
- Đăng nhập / Đăng ký
- Quản lý tài khoản

### Quản trị viên
- Dashboard thống kê
- **Báo cáo doanh thu** (theo ngày/tháng/danh mục + heatmap + xuất Excel)
- Quản lý sản phẩm (CRUD)
- Quản lý danh mục (CRUD)
- Quản lý người dùng

### Báo cáo doanh thu (Admin)
- **4 KPI cards**: Tổng doanh thu, Số đơn hàng, AOV, Sản phẩm đã bán (kèm % tăng trưởng so với kỳ trước)
- **Line chart**: Xu hướng doanh thu theo ngày
- **Bar chart**: Doanh thu 12 tháng trong năm (chọn năm)
- **Doughnut chart**: Phân bổ doanh thu theo danh mục
- **Heatmap 7×24**: Mật độ đơn hàng theo Thứ × Giờ (7 ngày / 30 ngày / 90 ngày)
- **Date range picker**: Lọc theo khoảng thời gian tùy ý + 5 preset (7 ngày, 30 ngày, tháng này, tháng trước, 90 ngày)
- **Xuất Excel**: 5 sheets (Tổng quan, Doanh thu theo ngày, Doanh thu theo danh mục, Top sản phẩm, Chi tiết đơn hàng)

API endpoints (Backend):
- `GET /api/analytics/revenue/summary?from=&to=` — Tổng quan + so sánh kỳ trước
- `GET /api/analytics/revenue/daily?from=&to=` — Doanh thu từng ngày
- `GET /api/analytics/revenue/monthly?year=2026` — Doanh thu 12 tháng
- `GET /api/analytics/revenue/by-category?from=&to=` — Doanh thu theo danh mục
- `GET /api/analytics/revenue/heatmap?days=30` — Heatmap
- `GET /api/analytics/export/revenue?from=&to=` — Xuất Excel

---

## Tạo Admin User

Truy cập MongoDB shell và chạy:

```javascript
db.users.updateOne(
  { "email": "admin@example.com" },
  { "$set": { "role": "admin" } }
)
```

---

## Giấy phép

MIT License
