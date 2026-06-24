export const categories = [
  { id: 1, name: 'Smartphone', slug: 'smartphone', icon: 'smartphone', count: 5 },
  { id: 2, name: 'Laptop', slug: 'laptop', icon: 'laptop', count: 3 },
  { id: 3, name: 'Tablet', slug: 'tablet', icon: 'tablet', count: 2 },
  { id: 4, name: 'Tai nghe', slug: 'tai-nghe', icon: 'headphones', count: 2 },
  { id: 5, name: 'Phụ kiện', slug: 'phu-kien', icon: 'accessories', count: 3 },
  { id: 6, name: 'Gaming', slug: 'gaming', icon: 'gaming', count: 3 },
  { id: 7, name: 'Thời trang nam', slug: 'thoi-trang-nam', icon: 'shirt', count: 3 },
  { id: 8, name: 'Thời trang nữ', slug: 'thoi-trang-nu', icon: 'dress', count: 3 },
  { id: 9, name: 'Giày dép', slug: 'giay-dep', icon: 'shoe', count: 3 },
  { id: 10, name: 'Túi xách', slug: 'tui-xach', icon: 'bag', count: 3 },
];

export const products = [
  // Smartphone (6 products)
  {
    id: 1, name: 'iPhone 15 Pro Max', price: 32990000, originalPrice: 35990000,
    image: 'https://images.unsplash.com/photo-1592750475338-74b7b21085ab?w=400&h=400&fit=crop',
    category: 'Smartphone', categorySlug: 'smartphone', rating: 4.8, sold: 1250,
    description: 'iPhone 15 Pro Max với chip A17 Pro, màn hình Super Retina XDR 6.7 inch, camera 48MP, khung titanium cao cấp.',
    specs: { 'Màn hình': '6.7 inch', 'Chip': 'A17 Pro', 'RAM': '8GB', 'Bộ nhớ': '256GB', 'Camera': '48MP' },
  },
  {
    id: 2, name: 'Samsung Galaxy S24 Ultra', price: 27990000, originalPrice: 29990000,
    image: 'https://images.unsplash.com/photo-1610945265064-0e34e5519bbf?w=400&h=400&fit=crop',
    category: 'Smartphone', categorySlug: 'smartphone', rating: 4.7, sold: 980,
    description: 'Samsung Galaxy S24 Ultra với S Pen tích hợp, camera 200MP, màn hình Dynamic AMOLED 2X 6.8 inch.',
    specs: { 'Màn hình': '6.8 inch', 'Chip': 'Snapdragon 8 Gen 3', 'RAM': '12GB', 'Bộ nhớ': '256GB' },
  },
  {
    id: 3, name: 'Xiaomi 14 Pro', price: 18990000, originalPrice: 21990000,
    image: 'https://images.unsplash.com/photo-1525547719571-a2d4ac8945e2?w=400&h=400&fit=crop',
    category: 'Smartphone', categorySlug: 'smartphone', rating: 4.6, sold: 756,
    description: 'Xiaomi 14 Pro với chip Snapdragon 8 Gen 3, camera Leica 50MP, sạc nhanh 120W.',
    specs: { 'Màn hình': '6.73 inch', 'Chip': 'Snapdragon 8 Gen 3', 'RAM': '12GB', 'Bộ nhớ': '256GB' },
  },
  {
    id: 4, name: 'Google Pixel 8 Pro', price: 22990000, originalPrice: 25990000,
    image: 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=400&h=400&fit=crop',
    category: 'Smartphone', categorySlug: 'smartphone', rating: 4.7, sold: 645,
    description: 'Google Pixel 8 Pro với chip Tensor G3, camera 50MP, AI Gemini, Android thuần túy.',
    specs: { 'Màn hình': '6.7 inch', 'Chip': 'Tensor G3', 'RAM': '12GB', 'Bộ nhớ': '128GB' },
  },
  {
    id: 5, name: 'OPPO Find X7 Pro', price: 19990000, originalPrice: 22990000,
    image: 'https://images.unsplash.com/photo-1592899677977-9c10ca588bbd?w=400&h=400&fit=crop',
    category: 'Smartphone', categorySlug: 'smartphone', rating: 4.6, sold: 534,
    description: 'OPPO Find X7 Pro với camera Hasselblad 50MP, chip Snapdragon 8 Gen 3, sạc 100W.',
    specs: { 'Màn hình': '6.82 inch', 'Chip': 'Snapdragon 8 Gen 3', 'RAM': '16GB', 'Bộ nhớ': '256GB' },
  },

  // Laptop (3 products)
  {
    id: 6, name: 'MacBook Pro M3 Max 16"', price: 72990000, originalPrice: 79990000,
    image: 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=400&h=400&fit=crop',
    category: 'Laptop', categorySlug: 'laptop', rating: 4.9, sold: 456,
    description: 'MacBook Pro M3 Max với chip M3 Max, màn hình Liquid Retina XDR 16 inch, 36GB RAM, 1TB SSD.',
    specs: { 'Màn hình': '16.2 inch', 'Chip': 'Apple M3 Max', 'RAM': '36GB', 'Bộ nhớ': '1TB SSD' },
  },
  {
    id: 7, name: 'ASUS ROG Zephyrus G16', price: 45990000, originalPrice: 49990000,
    image: 'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=400&h=400&fit=crop',
    category: 'Laptop', categorySlug: 'laptop', rating: 4.7, sold: 623,
    description: 'ASUS ROG Zephyrus G16 với Intel Core i9, RTX 4070, màn hình 16 inch 240Hz OLED.',
    specs: { 'Màn hình': '16 inch OLED 240Hz', 'Chip': 'Intel Core i9', 'RAM': '32GB', 'GPU': 'RTX 4070' },
  },
  {
    id: 8, name: 'Dell XPS 15', price: 38990000, originalPrice: 42990000,
    image: 'https://images.unsplash.com/photo-1531297484001-80022131f5a1?w=400&h=400&fit=crop',
    category: 'Laptop', categorySlug: 'laptop', rating: 4.6, sold: 389,
    description: 'Dell XPS 15 với Intel Core i7, OLED 3.5K display, 16GB RAM, thiết kế siêu mỏng.',
    specs: { 'Màn hình': '15.6 inch 3.5K OLED', 'Chip': 'Intel Core i7', 'RAM': '16GB', 'Bộ nhớ': '512GB SSD' },
  },

  // Tablet (2 products)
  {
    id: 9, name: 'iPad Pro M4 12.9"', price: 27990000, originalPrice: 30990000,
    image: 'https://images.unsplash.com/photo-1544244015-0df4b3ffc6b0?w=400&h=400&fit=crop',
    category: 'Tablet', categorySlug: 'tablet', rating: 4.8, sold: 812,
    description: 'iPad Pro M4 với chip Apple M4, màn hình Ultra Retina XDR 12.9 inch, hỗ trợ Apple Pencil Pro.',
    specs: { 'Màn hình': '12.9 inch', 'Chip': 'Apple M4', 'RAM': '8GB', 'Bộ nhớ': '256GB' },
  },
  {
    id: 10, name: 'Samsung Galaxy Tab S9 Ultra', price: 24990000, originalPrice: 27990000,
    image: 'https://images.unsplash.com/photo-1561154464-82e9adf32764?w=400&h=400&fit=crop',
    category: 'Tablet', categorySlug: 'tablet', rating: 4.7, sold: 567,
    description: 'Samsung Galaxy Tab S9 Ultra với màn hình Dynamic AMOLED 2X 14.6 inch, S Pen included.',
    specs: { 'Màn hình': '14.6 inch', 'Chip': 'Snapdragon 8 Gen 2', 'RAM': '12GB', 'Bộ nhớ': '256GB' },
  },

  // Tai nghe (2 products)
  {
    id: 11, name: 'Sony WH-1000XM5', price: 7990000, originalPrice: 9990000,
    image: 'https://images.unsplash.com/photo-1618366712010-f4ae9c647dcb?w=400&h=400&fit=crop',
    category: 'Tai nghe', categorySlug: 'tai-nghe', rating: 4.9, sold: 2340,
    description: 'Tai nghe Sony WH-1000XM5 với công nghệ khử tiếng ồn hàng đầu, pin 30 giờ, driver 30mm.',
    specs: { 'Loại': 'Over-ear wireless', 'Kết nối': 'Bluetooth 5.2', 'Pin': '30 giờ', 'Khử tiếng ồn': 'Active NC' },
  },
  {
    id: 12, name: 'AirPods Pro 2', price: 6490000, originalPrice: 7490000,
    image: 'https://images.unsplash.com/photo-1600294037681-c80b4cb5b434?w=400&h=400&fit=crop',
    category: 'Tai nghe', categorySlug: 'tai-nghe', rating: 4.8, sold: 3456,
    description: 'AirPods Pro 2 với chip H2, khử tiếng ồn chủ động, Spatial Audio, chống nước IPX4.',
    specs: { 'Loại': 'In-ear wireless', 'Chip': 'Apple H2', 'Pin': '6 giờ', 'Chống nước': 'IPX4' },
  },

  // Phụ kiện (3 products)
  {
    id: 13, name: 'Apple Watch Ultra 2', price: 18990000, originalPrice: 19990000,
    image: 'https://images.unsplash.com/photo-1434493789847-2f02dc6ca35d?w=400&h=400&fit=crop',
    category: 'Phụ kiện', categorySlug: 'phu-kien', rating: 4.9, sold: 567,
    description: 'Apple Watch Ultra 2 với titanium grade 5, màn hình Sapphire 49mm, 36 giờ pin.',
    specs: { 'Màn hình': '49mm Sapphire', 'Chip': 'S9 SiP', 'Pin': '36 giờ', 'Chống nước': '100m' },
  },
  {
    id: 14, name: 'Sạc dự phòng 20000mAh', price: 990000, originalPrice: 1290000,
    image: 'https://images.unsplash.com/photo-1615526675159-e248c3021d3f?w=400&h=400&fit=crop',
    category: 'Phụ kiện', categorySlug: 'phu-kien', rating: 4.6, sold: 6789,
    description: 'Sạc dự phòng 20000mAh với sạc nhanh 65W PD, 2 cổng USB-C, 1 USB-A.',
    specs: { 'Dung lượng': '20000mAh', 'Sạc ra': '65W PD', 'Cổng': '2 USB-C, 1 USB-A' },
  },
  {
    id: 15, name: 'Logitech MX Master 3S', price: 2490000, originalPrice: 2990000,
    image: 'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=400&h=400&fit=crop',
    category: 'Phụ kiện', categorySlug: 'phu-kien', rating: 4.8, sold: 2345,
    description: 'Chuột Logitech MX Master 3S với Quiet Click, 8000 DPI, sạc USB-C.',
    specs: { 'Kết nối': 'Bluetooth + USB', 'Sensor': '8000 DPI', 'Pin': '70 ngày', 'Sạc': 'USB-C' },
  },

  // Gaming (3 products)
  {
    id: 16, name: 'PlayStation 5 Slim', price: 14990000, originalPrice: 16990000,
    image: 'https://images.unsplash.com/photo-1606144042614-b2417e99c4e3?w=400&h=400&fit=crop',
    category: 'Gaming', categorySlug: 'gaming', rating: 4.9, sold: 1567,
    description: 'PlayStation 5 với SSD 825GB, hỗ trợ 4K/120fps, Ray tracing, DualSense controller.',
    specs: { 'CPU': 'AMD Zen 2', 'GPU': 'RDNA 2', 'RAM': '16GB', 'Bộ nhớ': '825GB SSD' },
  },
  {
    id: 17, name: 'Gaming Chair DXRacer', price: 8990000, originalPrice: 11990000,
    image: 'https://images.unsplash.com/photo-1598550476439-6847785fcea6?w=400&h=400&fit=crop',
    category: 'Gaming', categorySlug: 'gaming', rating: 4.5, sold: 432,
    description: 'Gaming Chair DXRacer Formula Series với chất liệu da cao cấp, hỗ trợ lưng 4D.',
    specs: { 'Chất liệu': 'Da PU cao cấp', 'Đệm': 'Bọt foam', 'Hỗ trợ': 'Cổ, lưng, eo', 'Tải trọng': '100kg' },
  },
  {
    id: 18, name: 'ASUS ROG Phone 8', price: 22990000, originalPrice: 25990000,
    image: 'https://images.unsplash.com/photo-1612531386530-97286d97c2d2?w=400&h=400&fit=crop',
    category: 'Gaming', categorySlug: 'gaming', rating: 4.8, sold: 876,
    description: 'ASUS ROG Phone 8 với Snapdragon 8 Gen 3, màn hình 165Hz AMOLED.',
    specs: { 'Màn hình': '6.78 inch 165Hz', 'Chip': 'Snapdragon 8 Gen 3', 'RAM': '16GB', 'Pin': '5500mAh' },
  },

  // Thời trang nam (3 products)
  {
    id: 19, name: 'Áo sơ mi nam cao cấp', price: 590000, originalPrice: 890000,
    image: 'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?w=400&h=400&fit=crop',
    category: 'Thời trang nam', categorySlug: 'thoi-trang-nam', rating: 4.5, sold: 2340,
    description: 'Áo sơ mi nam form Regular, vải cotton 100%, nhiều màu sắc lựa chọn.',
    specs: { 'Chất liệu': 'Cotton 100%', 'Form': 'Regular fit', 'Màu sắc': 'Nhiều màu', 'Kích cỡ': 'S - 3XL' },
  },
  {
    id: 20, name: 'Áo phông nam basic', price: 199000, originalPrice: 350000,
    image: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=400&h=400&fit=crop',
    category: 'Thời trang nam', categorySlug: 'thoi-trang-nam', rating: 4.6, sold: 5670,
    description: 'Áo phông nam basic cotton, form standard, thoáng mát, dễ phối đồ.',
    specs: { 'Chất liệu': 'Cotton', 'Form': 'Standard', 'Màu sắc': 'Đen, Trắng, Xám', 'Kích cỡ': 'S - XL' },
  },
  {
    id: 21, name: 'Quần jeans nam slim fit', price: 750000, originalPrice: 990000,
    image: 'https://images.unsplash.com/photo-1542272604-787c3835535d?w=400&h=400&fit=crop',
    category: 'Thời trang nam', categorySlug: 'thoi-trang-nam', rating: 4.4, sold: 1890,
    description: 'Quần jeans nam ống slim fit, chất vải jean co giãn, bền đẹp.',
    specs: { 'Chất liệu': 'Jean co giãn', 'Form': 'Slim fit', 'Màu sắc': 'Xanh đậm, Xanh nhạt', 'Kích cỡ': '28 - 36' },
  },

  // Thời trang nữ (3 products)
  {
    id: 22, name: 'Váy maxi hoa nhí', price: 650000, originalPrice: 890000,
    image: 'https://images.unsplash.com/photo-1572804013309-59a88b7e92f1?w=400&h=400&fit=crop',
    category: 'Thời trang nữ', categorySlug: 'thoi-trang-nu', rating: 4.7, sold: 3450,
    description: 'Váy maxi hoa nhí xếp ly, chất vải mềm mại, thoáng mát, phong cách Hàn Quốc.',
    specs: { 'Chất liệu': 'Voan', 'Form': 'Maxi', 'Màu sắc': 'Hồng, Xanh, Trắng', 'Kích cỡ': 'S - L' },
  },
  {
    id: 23, name: 'Áo croptop nữ', price: 299000, originalPrice: 450000,
    image: 'https://images.unsplash.com/photo-1485968579580-b6d095142e6e?w=400&h=400&fit=crop',
    category: 'Thời trang nữ', categorySlug: 'thoi-trang-nu', rating: 4.5, sold: 4560,
    description: 'Áo croptop nữ basic, chất vải thun cotton co giãn, form regular fit.',
    specs: { 'Chất liệu': 'Thun cotton', 'Form': 'Croptop', 'Màu sắc': 'Nhiều màu', 'Kích cỡ': 'S - M' },
  },
  {
    id: 24, name: 'Quần short nữ', price: 350000, originalPrice: 490000,
    image: 'https://images.unsplash.com/photo-1591195853828-11db59a44f6b?w=400&h=400&fit=crop',
    category: 'Thời trang nữ', categorySlug: 'thoi-trang-nu', rating: 4.6, sold: 2890,
    description: 'Quần short nữ cạp cao, chất vải thun lạnh mềm mịn, thoáng mát.',
    specs: { 'Chất liệu': 'Thun lạnh', 'Form': 'Cạp cao', 'Màu sắc': 'Đen, Trắng, Kem', 'Kích cỡ': 'S - XL' },
  },

  // Giày dép (3 products)
  {
    id: 25, name: 'Giày thể thao Nike Air Max', price: 3500000, originalPrice: 4500000,
    image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=400&h=400&fit=crop',
    category: 'Giày dép', categorySlug: 'giay-dep', rating: 4.8, sold: 1230,
    description: 'Giày thể thao Nike Air Max 90, thiết kế sneaker iconic, đế Air cushion êm ái.',
    specs: { 'Thương hiệu': 'Nike', 'Loại': 'Running', 'Chất liệu': 'Da tổng hợp', 'Kích cỡ': '38 - 44' },
  },
  {
    id: 26, name: 'Giày sneakers Adidas', price: 2800000, originalPrice: 3800000,
    image: 'https://images.unsplash.com/photo-1608231387042-66d1773070a5?w=400&h=400&fit=crop',
    category: 'Giày dép', categorySlug: 'giay-dep', rating: 4.7, sold: 980,
    description: 'Giày sneakers Adidas Forum Low, phong cách retro, chất liệu da premium.',
    specs: { 'Thương hiệu': 'Adidas', 'Loại': 'Streetwear', 'Chất liệu': 'Da', 'Kích cỡ': '38 - 44' },
  },
  {
    id: 27, name: 'Dép lê nữ đế bông', price: 150000, originalPrice: 250000,
    image: 'https://images.unsplash.com/photo-1603487742131-4160ec999306?w=400&h=400&fit=crop',
    category: 'Giày dép', categorySlug: 'giay-dep', rating: 4.4, sold: 5670,
    description: 'Dép lê nữ đế bông siêu nhẹ, chất dẻo EVA êm ái, nhiều màu sắc.',
    specs: { 'Loại': 'Dép lê', 'Chất liệu': 'EVA foam', 'Màu sắc': 'Nhiều màu', 'Kích cỡ': '35 - 40' },
  },

  // Túi xách (3 products)
  {
    id: 28, name: 'Túi xách nữ đeo chéo', price: 890000, originalPrice: 1290000,
    image: 'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=400&h=400&fit=crop',
    category: 'Túi xách', categorySlug: 'tui-xach', rating: 4.6, sold: 2340,
    description: 'Túi xách nữ đeo chéo form nhỏ xinh, chất da tổng hợp cao cấp, nhiều ngăn.',
    specs: { 'Loại': 'Túi đeo chéo', 'Chất liệu': 'Da tổng hợp', 'Kích thước': '20x15x8cm', 'Màu sắc': 'Đen, Nâu, Kem' },
  },
  {
    id: 29, name: 'Túi tote nữ workwear', price: 1200000, originalPrice: 1690000,
    image: 'https://images.unsplash.com/photo-1590874103328-eac38a683ce7?w=400&h=400&fit=crop',
    category: 'Túi xách', categorySlug: 'tui-xach', rating: 4.7, sold: 1560,
    description: 'Túi tote nữ phong cách workwear, rộng rãi, chất vải canvas bền đẹp.',
    specs: { 'Loại': 'Túi tote', 'Chất liệu': 'Canvas', 'Kích thước': '35x30x12cm', 'Màu sắc': 'Đen, Be, Xanh' },
  },
  {
    id: 30, name: 'Ba lô laptop 15.6 inch', price: 750000, originalPrice: 990000,
    image: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=400&h=400&fit=crop',
    category: 'Túi xách', categorySlug: 'tui-xach', rating: 4.5, sold: 3450,
    description: 'Ba lô laptop chống sốc 15.6 inch, nhiều ngăn, chất vải nylon chống nước.',
    specs: { 'Loại': 'Ba lô', 'Chất liệu': 'Nylon chống nước', 'Kích thước': '45x32x15cm', 'Tương thích': '15.6 inch' },
  },
];

export const vouchers = [
  { code: 'GIAM10', discount: 10, type: 'percent', maxDiscount: 500000 },
  { code: 'GIAM50K', discount: 50000, type: 'fixed', maxDiscount: 50000 },
  { code: 'FREESHIP', discount: 0, type: 'shipping', maxDiscount: 30000 },
  { code: 'SUMMER20', discount: 20, type: 'percent', maxDiscount: 1000000 },
];

export const formatPrice = (price) => {
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    minimumFractionDigits: 0,
  }).format(price);
};

export const formatPriceShort = (price) => {
  if (price >= 1000000) {
    return `${(price / 1000000).toFixed(1)}Tr`;
  }
  return price.toLocaleString('vi-VN');
};

export const calculateDiscount = (original, sale) => {
  return Math.round(((original - sale) / original) * 100);
};

export const getFeaturedProducts = () => {
  return products.filter(p => p.rating >= 4.7).slice(0, 8);
};

export const getTopSellingProducts = () => {
  return [...products].sort((a, b) => b.sold - a.sold).slice(0, 8);
};

export const getProductById = (id) => {
  return products.find(p => p.id === parseInt(id)) || null;
};

export const getProductsByCategory = (categorySlug) => {
  return products.filter(p => p.categorySlug === categorySlug);
};

export const getRelatedProducts = (product, limit = 6) => {
  return products
    .filter(p => p.categorySlug === product.categorySlug && p.id !== product.id)
    .slice(0, limit);
};

export const getProductsByPriceRange = (min, max) => {
  return products.filter(p => p.price >= min && p.price <= max);
};

export const searchProducts = (query) => {
  const q = query.toLowerCase();
  return products.filter(p =>
    p.name.toLowerCase().includes(q) ||
    p.category.toLowerCase().includes(q) ||
    p.description.toLowerCase().includes(q)
  );
};

export const mockOrders = [
  { id: 'DH001', customer: 'Nguyễn Văn A', phone: '0912345678', address: '123 Đường ABC, Quận 1, TP.HCM', items: [{ productId: 1, quantity: 1 }], total: 32990000, status: 'delivered', date: '2026-04-05' },
  { id: 'DH002', customer: 'Trần Thị B', phone: '0987654321', address: '456 Đường XYZ, Quận 2, TP.HCM', items: [{ productId: 19, quantity: 2 }], total: 1180000, status: 'shipping', date: '2026-04-06' },
  { id: 'DH003', customer: 'Lê Văn C', phone: '0934567890', address: '789 Đường DEF, Quận 3, TP.HCM', items: [{ productId: 25, quantity: 1 }], total: 3500000, status: 'processing', date: '2026-04-07' },
  { id: 'DH004', customer: 'Phạm Thị D', phone: '0976543210', address: '321 Đường GHI, Quận 4, TP.HCM', items: [{ productId: 6, quantity: 1 }], total: 72990000, status: 'pending', date: '2026-04-08' },
  { id: 'DH005', customer: 'Hoàng Văn E', phone: '0965432109', address: '654 Đường JKL, Quận 5, TP.HCM', items: [{ productId: 22, quantity: 1 }, { productId: 28, quantity: 1 }], total: 1540000, status: 'delivered', date: '2026-04-04' },
];

export const monthlyRevenue = [
  { month: 'Tháng 11', revenue: 425000000 },
  { month: 'Tháng 12', revenue: 680000000 },
  { month: 'Tháng 1', revenue: 520000000 },
  { month: 'Tháng 2', revenue: 395000000 },
  { month: 'Tháng 3', revenue: 610000000 },
  { month: 'Tháng 4', revenue: 785000000 },
];
