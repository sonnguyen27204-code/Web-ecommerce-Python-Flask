import React, { useState, useEffect, useCallback } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import {
  fetchDashboard, fetchTopProducts, fetchRevenue, fetchActivity,
  fetchCoupons, createCoupon, updateCoupon, deleteCoupon, toggleCoupon,
  fetchReviews, approveReview, rejectReview, deleteReviewAdmin,
  clearAdminError, clearAdminSuccess
} from '../store/slices/adminSlice'
import RevenueReport from './RevenueReport'
import AdminUsers from './AdminUsers'
import {
  FaChartLine, FaBox, FaShoppingCart, FaUsers, FaWarehouse,
  FaTags, FaStar, FaPlus, FaEdit, FaTrash,
  FaCheck, FaTimes, FaArrowUp, FaArrowDown, FaSync, FaToggleOn,
  FaToggleOff, FaSearch, FaExclamationTriangle,
  FaChevronLeft, FaChevronRight, FaDownload, FaSlidersH, FaChartBar, FaUserCog
} from 'react-icons/fa'
import { formatPrice } from '../mockData'
import API_URL from '../config'

// ====== MODAL COMPONENT ======
const Modal = ({ isOpen, onClose, title, children, width = 600 }) => {
  if (!isOpen) return null
  return (
    <div style={{
      position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.85)',
      zIndex: 1000, display: 'flex', alignItems: 'center',
      justifyContent: 'center', padding: '20px'
    }} onClick={onClose}>
      <div style={{
        background: '#1A1A1A', borderRadius: '16px', width: '100%',
        maxWidth: width, maxHeight: '90vh', overflow: 'auto',
        border: '1px solid #333'
      }} onClick={e => e.stopPropagation()}>
        <div style={{
          padding: '20px 24px', borderBottom: '1px solid #333',
          display: 'flex', justifyContent: 'space-between', alignItems: 'center'
        }}>
          <h2 style={{ fontSize: '16px', fontWeight: 700 }}>{title}</h2>
          <button onClick={onClose} style={{
            background: 'none', border: 'none', color: '#666',
            fontSize: '28px', cursor: 'pointer', lineHeight: 1
          }}>×</button>
        </div>
        <div style={{ padding: '24px' }}>{children}</div>
      </div>
    </div>
  )
}

// ====== BADGE ======
const StatusBadge = ({ status }) => {
  const map = {
    pending: { bg: '#8B5CF620', color: '#8B5CF6', text: 'Chờ xử lý' },
    confirmed: { bg: '#3B82F620', color: '#3B82F6', text: 'Đã xác nhận' },
    processing: { bg: '#F59E0B20', color: '#F59E0B', text: 'Đang xử lý' },
    shipping: { bg: '#6366F120', color: '#6366F1', text: 'Đang giao' },
    delivered: { bg: '#10B98120', color: '#10B981', text: 'Đã giao' },
    cancelled: { bg: '#EF444420', color: '#EF4444', text: 'Đã hủy' },
    active: { bg: '#10B98120', color: '#10B981', text: 'Đang bật' },
    inactive: { bg: '#EF444420', color: '#EF4444', text: 'Đã tắt' },
    true: { bg: '#10B98120', color: '#10B981', text: 'Duyệt' },
    false: { bg: '#F59E0B20', color: '#F59E0B', text: 'Chờ duyệt' },
  }
  const s = map[status] || map.pending
  return (
    <span style={{
      background: s.bg, color: s.color, padding: '3px 10px',
      borderRadius: '20px', fontSize: '11px', fontWeight: 600
    }}>{s.text}</span>
  )
}

// ====== PAGINATION ======
const Pagination = ({ page, pages, onPageChange }) => {
  if (pages <= 1) return null
  return (
    <div style={{ display: 'flex', gap: '8px', justifyContent: 'center', paddingTop: '16px' }}>
      <button onClick={() => onPageChange(page - 1)} disabled={page <= 1} style={btnStyle('#333', '#fff', page <= 1)}>
        <FaChevronLeft size={12} />
      </button>
      {Array.from({ length: Math.min(pages, 5) }, (_, i) => {
        let p = i + 1
        if (pages > 5) {
          if (page > 3) p = page - 2 + i
          if (page > pages - 2) p = pages - 4 + i
        }
        if (p < 1 || p > pages) return null
        return (
          <button key={p} onClick={() => onPageChange(p)} style={{
            ...btnStyle('#333', '#fff', false),
            background: p === page ? '#FF3B30' : '#333'
          }}>{p}</button>
        )
      })}
      <button onClick={() => onPageChange(page + 1)} disabled={page >= pages} style={btnStyle('#333', '#fff', page >= pages)}>
        <FaChevronRight size={12} />
      </button>
    </div>
  )
}

const btnStyle = (bg, color, disabled) => ({
  padding: '6px 12px', background: disabled ? '#252525' : bg,
  color: disabled ? '#666' : color, border: 'none',
  borderRadius: '6px', fontSize: '12px', cursor: disabled ? 'not-allowed' : 'pointer',
  display: 'flex', alignItems: 'center', gap: '4px'
})

// ====== MAIN COMPONENT ======
const AdminDashboard = () => {
  const dispatch = useDispatch()
  const { dashboard, topProducts, revenue, activities, coupons, reviews, loading, error, success } = useSelector(s => s.admin)

  const [activeTab, setActiveTab] = useState('dashboard')
  const [products, setProducts] = useState([])
  const [orders, setOrders] = useState([])
  const [loadingPage, setLoadingPage] = useState(true)
  const [selectedCategory, setSelectedCategory] = useState('all')

  // Coupon modal
  const [showCouponModal, setShowCouponModal] = useState(false)
  const [editingCoupon, setEditingCoupon] = useState(null)
  const [couponForm, setCouponForm] = useState({
    code: '', description: '', discount_type: 'percent', discount_value: '',
    max_discount: '', min_order_value: '', usage_limit: '',
    expires_at: '', starts_at: '', is_active: true
  })

  // Product modal
  const [allCategories, setAllCategories] = useState([])
  const [showProductModal, setShowProductModal] = useState(false)
  const [editingProduct, setEditingProduct] = useState(null)
  const [productForm, setProductForm] = useState({
    name: '', description: '', price: '', original_price: '',
    category_id: '', brand: '', stock: '', images: '',
    is_featured: false
  })
  const [savingProduct, setSavingProduct] = useState(false)
  const [confirmDeleteProduct, setConfirmDeleteProduct] = useState(null)

  // Toast notification
  const [toast, setToast] = useState(null)
  const showToast = useCallback((msg, type = 'success') => {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 3000)
  }, [])

  // Load dashboard + products on mount
  useEffect(() => {
    dispatch(fetchDashboard())
    loadProducts()
    loadOrders()
    loadAllCategories()
  }, [dispatch])

  const loadAllCategories = async () => {
    try {
      const res = await fetch(`${API_URL}/categories`)
      const data = await res.json()
      setAllCategories(data.categories || data || [])
    } catch {}
  }

  // Load tab data
  useEffect(() => {
    if (activeTab === 'dashboard') { dispatch(fetchDashboard()); dispatch(fetchActivity()) }
    if (activeTab === 'coupons') { dispatch(fetchCoupons({ limit: 50 })) }
    if (activeTab === 'reviews') { dispatch(fetchReviews({ limit: 20 })) }
  }, [activeTab, dispatch])

  useEffect(() => {
    if (success.coupon) { showToast(success.coupon); dispatch(clearAdminSuccess('coupon')) }
    if (error.coupon) { showToast(error.coupon, 'error'); dispatch(clearAdminError('coupon')) }
  }, [success.coupon, error.coupon])

  const loadProducts = async () => {
    setLoadingPage(true)
    try {
      const res = await fetch(`${API_URL}/products?limit=200`)
      const data = await res.json()
      const list = data.products || []
      setProducts(list)
      setStockProducts(list)
    } catch { }
    setLoadingPage(false)
  }

  const loadOrders = async () => {
    try {
      const token = localStorage.getItem('token')
      const res = await fetch(`${API_URL}/admin/orders?limit=50`, {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      if (res.ok) {
        const data = await res.json()
        setOrders(data.orders || [])
      }
    } catch { }
  }

  // ---- STOCK MANAGEMENT ----
  const [stockProducts, setStockProducts] = useState([])
  const [stockAdjustments, setStockAdjustments] = useState({})
  const [editingStock, setEditingStock] = useState({})
  const [stockMsg, setStockMsg] = useState({})
  const [savingStock, setSavingStock] = useState(null)

  useEffect(() => {
    if (activeTab === 'stock' || activeTab === 'products') {
      setStockProducts(products)
    }
  }, [activeTab, products])

  const handleUpdateStock = async (productId) => {
    const newStock = parseInt(editingStock[productId])
    if (isNaN(newStock) || newStock < 0) {
      setStockMsg(p => ({ ...p, [productId]: { type: 'error', text: 'Stock không hợp lệ' } }))
      return
    }
    setSavingStock(productId)
    try {
      const token = localStorage.getItem('token')
      const res = await fetch(`${API_URL}/admin/stock/${productId}`, {
        method: 'PUT',
        headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ stock: newStock })
      })
      if (res.ok) {
        setStockMsg(p => ({ ...p, [productId]: { type: 'success', text: 'Đã lưu!' } }))
        setEditingStock(p => { const n = { ...p }; delete n[productId]; return n })
        setProducts(prev => prev.map(p => p._id === productId ? { ...p, stock: newStock } : p))
        setStockProducts(prev => prev.map(p => p._id === productId ? { ...p, stock: newStock } : p))
        setTimeout(() => setStockMsg(p => { const n = { ...p }; delete n[productId]; return n }), 2000)
      } else {
        const d = await res.json()
        setStockMsg(p => ({ ...p, [productId]: { type: 'error', text: d.error || 'Lỗi' } }))
      }
    } catch {
      setStockMsg(p => ({ ...p, [productId]: { type: 'error', text: 'Lỗi kết nối' } }))
    }
    setSavingStock(null)
  }

  const handleAdjustStock = async (productId, adjustment) => {
    if (!adjustment || adjustment === 0) return
    setSavingStock(productId)
    try {
      const token = localStorage.getItem('token')
      const res = await fetch(`${API_URL}/admin/stock/${productId}/adjust`, {
        method: 'PUT',
        headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ adjustment, reason: 'Admin adjust' })
      })
      if (res.ok) {
        const d = await res.json()
        const newStock = d.new_stock
        setStockMsg(p => ({ ...p, [productId]: { type: 'success', text: `${d.previous_stock} → ${newStock}` } }))
        setStockAdjustments(p => { const n = { ...p }; delete n[productId]; return n })
        setProducts(prev => prev.map(p => p._id === productId ? { ...p, stock: newStock } : p))
        setStockProducts(prev => prev.map(p => p._id === productId ? { ...p, stock: newStock } : p))
        setTimeout(() => setStockMsg(p => { const n = { ...p }; delete n[productId]; return n }), 3000)
      }
    } catch {
      setStockMsg(p => ({ ...p, [productId]: { type: 'error', text: 'Lỗi kết nối' } }))
    }
    setSavingStock(null)
  }

  // ---- PRODUCT HANDLERS ----
  const openProductModal = (p = null) => {
    if (p) {
      setEditingProduct(p)
      setProductForm({
        name: p.name || '',
        description: p.description || '',
        price: p.price ?? '',
        original_price: p.original_price ?? '',
        category_id: p.category_id || '',
        brand: p.brand || '',
        stock: p.stock ?? '',
        images: (p.images || []).join('\n'),
        is_featured: !!p.is_featured
      })
    } else {
      setEditingProduct(null)
      setProductForm({
        name: '', description: '', price: '', original_price: '',
        category_id: allCategories[0]?._id || '', brand: '', stock: '0',
        images: '', is_featured: false
      })
    }
    setShowProductModal(true)
  }

  const handleSaveProduct = async (e) => {
    e.preventDefault()
    if (!productForm.name) { showToast('Tên sản phẩm là bắt buộc', 'error'); return }
    if (!productForm.price) { showToast('Giá là bắt buộc', 'error'); return }
    if (!productForm.category_id) { showToast('Danh mục là bắt buộc', 'error'); return }

    const images = productForm.images.split('\n').map(s => s.trim()).filter(Boolean)
    const payload = {
      name: productForm.name,
      description: productForm.description,
      price: parseFloat(productForm.price),
      original_price: productForm.original_price ? parseFloat(productForm.original_price) : parseFloat(productForm.price),
      category_id: productForm.category_id,
      brand: productForm.brand,
      stock: parseInt(productForm.stock || 0),
      images,
      is_featured: !!productForm.is_featured
    }

    setSavingProduct(true)
    try {
      const token = localStorage.getItem('token')
      const url = editingProduct
        ? `${API_URL}/products/${editingProduct._id}`
        : `${API_URL}/products/`
      const method = editingProduct ? 'PUT' : 'POST'
      const res = await fetch(url, {
        method,
        headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })
      const data = await res.json()
      if (res.ok) {
        showToast(editingProduct ? 'Đã cập nhật sản phẩm' : 'Đã thêm sản phẩm mới')
        setShowProductModal(false)
        await loadProducts()
      } else {
        showToast(data.error || 'Lỗi khi lưu sản phẩm', 'error')
      }
    } catch {
      showToast('Lỗi kết nối', 'error')
    }
    setSavingProduct(false)
  }

  const handleDeleteProduct = async (p) => {
    const token = localStorage.getItem('token')
    try {
      const res = await fetch(`${API_URL}/products/${p._id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      })
      if (res.ok) {
        showToast(`Đã xóa "${p.name}"`)
        await loadProducts()
        setConfirmDeleteProduct(null)
      } else {
        const d = await res.json()
        showToast(d.error || 'Lỗi khi xóa', 'error')
      }
    } catch {
      showToast('Lỗi kết nối', 'error')
    }
  }

  // ---- COUPON HANDLERS ----
  const openCouponModal = (c = null) => {
    if (c) {
      setEditingCoupon(c)
      setCouponForm({
        code: c.code, description: c.description || '',
        discount_type: c.discount_type, discount_value: c.discount_value || '',
        max_discount: c.max_discount || '', min_order_value: c.min_order_value || '',
        usage_limit: c.usage_limit || '',
        starts_at: c.starts_at ? c.starts_at.slice(0, 16) : '',
        expires_at: c.expires_at ? c.expires_at.slice(0, 16) : '',
        is_active: c.is_active
      })
    } else {
      setEditingCoupon(null)
      setCouponForm({ code: '', description: '', discount_type: 'percent', discount_value: '', max_discount: '', min_order_value: '', usage_limit: '', starts_at: '', expires_at: '', is_active: true })
    }
    setShowCouponModal(true)
  }

  const handleSaveCoupon = async (e) => {
    e.preventDefault()
    if (!couponForm.code) { showToast('Mã coupon là bắt buộc', 'error'); return }
    if (!couponForm.discount_value) { showToast('Giá trị giảm là bắt buộc', 'error'); return }

    const payload = {
      ...couponForm,
      discount_value: parseFloat(couponForm.discount_value),
      max_discount: couponForm.max_discount ? parseFloat(couponForm.max_discount) : null,
      min_order_value: couponForm.min_order_value ? parseFloat(couponForm.min_order_value) : 0,
      usage_limit: couponForm.usage_limit ? parseInt(couponForm.usage_limit) : null,
    }

    if (editingCoupon) {
      const result = await dispatch(updateCoupon({ id: editingCoupon._id, data: payload }))
      if (!result.error) { setShowCouponModal(false); dispatch(fetchCoupons({ limit: 50 })) }
    } else {
      const result = await dispatch(createCoupon(payload))
      if (!result.error) { setShowCouponModal(false); dispatch(fetchCoupons({ limit: 50 })) }
    }
  }

  // Stats cards
  const stats = dashboard ? [
    { label: 'Doanh thu tháng', value: formatPrice(dashboard.revenue?.month || 0), icon: <FaChartLine />, color: '#10B981', change: null },
    { label: 'Đơn hàng tháng', value: (dashboard.orders?.orders_month || 0).toLocaleString(), icon: <FaShoppingCart />, color: '#FF3B30', change: null },
    { label: 'Khách hàng', value: (dashboard.users?.total || 0).toLocaleString(), icon: <FaUsers />, color: '#F59E0B', change: null },
    { label: 'Sản phẩm', value: (dashboard.products?.total || 0).toLocaleString(), icon: <FaBox />, color: '#6366F1', change: null },
  ] : []

  const filteredStockProducts = selectedCategory === 'all' ? stockProducts : stockProducts.filter(p => p.category_slug === selectedCategory)

  const categories = [...new Map(products.map(p => [p.category_slug, { slug: p.category_slug, name: p.category || p.category_slug }])).values()]

  const tabs = [
    { id: 'dashboard', label: 'Dashboard', icon: <FaChartLine /> },
    { id: 'reports', label: 'Báo cáo', icon: <FaChartBar /> },
    { id: 'users', label: 'Users', icon: <FaUserCog /> },
    { id: 'products', label: 'Sản phẩm', icon: <FaBox /> },
    { id: 'orders', label: 'Đơn hàng', icon: <FaShoppingCart /> },
    { id: 'stock', label: 'Kho hàng', icon: <FaWarehouse /> },
    { id: 'coupons', label: 'Mã giảm giá', icon: <FaTags /> },
    { id: 'reviews', label: 'Đánh giá', icon: <FaStar /> },
  ]

  const tabTitles = {
    dashboard: 'Dashboard',
    reports: 'Báo cáo doanh thu',
    users: 'Quản lý tài khoản User',
    products: 'Quản lý sản phẩm',
    orders: 'Quản lý đơn hàng',
    stock: 'Quản lý tồn kho',
    coupons: 'Quản lý mã giảm giá',
    reviews: 'Quản lý đánh giá'
  }

  return (
    <div className="admin-dashboard">
      {/* Sidebar */}
      <aside className="admin-sidebar">
        <div className="admin-sidebar__logo"><span style={{ color: '#FF3B30' }}>PREDATOR</span> Admin</div>
        <nav className="admin-sidebar__nav">
          {tabs.map(t => (
            <button
              key={t.id}
              className={`admin-sidebar__link ${activeTab === t.id ? 'active' : ''}`}
              onClick={() => setActiveTab(t.id)}
            >
              {t.icon} {t.label}
              {t.id === 'orders' && dashboard?.orders?.pending ? (
                <span style={{ marginLeft: 'auto', background: '#FF3B30', color: '#fff', fontSize: '10px', fontWeight: 700, padding: '2px 6px', borderRadius: '10px' }}>
                  {dashboard.orders.pending}
                </span>
              ) : null}
            </button>
          ))}
        </nav>
      </aside>

      {/* Main */}
      <main className="admin-main">
        <header className="admin-header">
          <h1>{tabTitles[activeTab]}</h1>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            {activeTab === 'coupons' && (
              <button className="btn btn-primary" style={{ background: '#FF3B30', border: 'none', borderRadius: '8px', padding: '8px 16px', display: 'flex', alignItems: 'center', gap: '6px' }}
                onClick={() => openCouponModal()}>
                <FaPlus size={14} /> Thêm mã
              </button>
            )}
          </div>
        </header>

        <div className="admin-content">
          {/* ===== DASHBOARD TAB ===== */}
          {activeTab === 'dashboard' && (
            <>
              {loadingPage ? (
                <div style={{ textAlign: 'center', padding: '80px', color: '#666' }}>Đang tải...</div>
              ) : (
                <>
                  <div className="admin-stats">
                    {stats.map((s, i) => (
                      <div key={i} className="admin-stat-card">
                        <div className="admin-stat-card__icon" style={{ background: `${s.color}20`, color: s.color }}>{s.icon}</div>
                        <div>
                          <p className="admin-stat-card__label">{s.label}</p>
                          <h3 className="admin-stat-card__value">{s.value}</h3>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Alert cards */}
                  {dashboard && (dashboard.products?.out_of_stock > 0 || dashboard.products?.low_stock > 0) && (
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                      {dashboard.products.out_of_stock > 0 && (
                        <div style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid #EF4444', borderRadius: '12px', padding: '16px', display: 'flex', alignItems: 'center', gap: '12px' }}>
                          <FaBox style={{ color: '#EF4444', fontSize: '24px' }} />
                          <div>
                            <p style={{ color: '#EF4444', fontWeight: 700 }}>{dashboard.products.out_of_stock} sản phẩm hết hàng</p>
                            <button style={{ background: 'none', border: 'none', color: '#EF4444', fontSize: '12px', cursor: 'pointer', padding: 0, fontWeight: 600 }}
                              onClick={() => setActiveTab('stock')}>Xem ngay →</button>
                          </div>
                        </div>
                      )}
                      {dashboard.products.low_stock > 0 && (
                        <div style={{ background: 'rgba(245,158,11,0.1)', border: '1px solid #F59E0B', borderRadius: '12px', padding: '16px', display: 'flex', alignItems: 'center', gap: '12px' }}>
                          <FaWarehouse style={{ color: '#F59E0B', fontSize: '24px' }} />
                          <div>
                            <p style={{ color: '#F59E0B', fontWeight: 700 }}>{dashboard.products.low_stock} sản phẩm sắp hết hàng</p>
                            <button style={{ background: 'none', border: 'none', color: '#F59E0B', fontSize: '12px', cursor: 'pointer', padding: 0, fontWeight: 600 }}
                              onClick={() => setActiveTab('stock')}>Xem ngay →</button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Order statuses */}
                  {dashboard && (
                    <div className="admin-section">
                      <div className="admin-section__header"><h3>Tổng quan đơn hàng</h3></div>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: '12px' }}>
                        {[
                          { label: 'Chờ xác nhận', count: dashboard.orders.pending, color: '#8B5CF6' },
                          { label: 'Đã xác nhận', count: dashboard.orders.confirmed, color: '#3B82F6' },
                          { label: 'Đang xử lý', count: dashboard.orders.processing || (dashboard.orders.confirmed || 0), color: '#F59E0B' },
                          { label: 'Đang giao', count: dashboard.orders.shipping, color: '#6366F1' },
                          { label: 'Đã giao', count: dashboard.orders.delivered, color: '#10B981' },
                          { label: 'Đã hủy', count: dashboard.orders.cancelled, color: '#EF4444' },
                        ].map((item, i) => (
                          <div key={i} style={{ background: '#252525', borderRadius: '10px', padding: '16px', textAlign: 'center' }}>
                            <p style={{ color: '#666', fontSize: '11px', marginBottom: '8px' }}>{item.label}</p>
                            <p style={{ fontSize: '24px', fontWeight: 800, color: item.color }}>{item.count || 0}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Recent orders */}
                  <div className="admin-section">
                    <div className="admin-section__header">
                      <h3>Đơn hàng gần đây</h3>
                      <button className="btn btn-sm" style={btnStyle('#333', '#fff', false)} onClick={() => setActiveTab('orders')}>Xem tất cả →</button>
                    </div>
                    <table className="admin-table">
                      <thead><tr><th>Mã đơn</th><th>Khách hàng</th><th>Tổng tiền</th><th>Trạng thái</th><th>Ngày</th></tr></thead>
                      <tbody>
                        {orders.slice(0, 8).map(o => (
                          <tr key={o._id}>
                            <td style={{ color: '#FF3B30', fontWeight: 700 }}>#{String(o._id).slice(-6).toUpperCase()}</td>
                            <td>{o.shipping_info?.name || o.shipping_info?.full_name || '—'}</td>
                            <td style={{ fontWeight: 600 }}>{formatPrice(o.total)}</td>
                            <td><StatusBadge status={o.status} /></td>
                            <td style={{ color: '#666', fontSize: '12px' }}>{o.created_at ? new Date(o.created_at).toLocaleDateString('vi-VN') : '—'}</td>
                          </tr>
                        ))}
                        {orders.length === 0 && (
                          <tr><td colSpan="5" style={{ textAlign: 'center', color: '#666', padding: '32px' }}>Chưa có đơn hàng nào</td></tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </>
          )}

          {/* ===== REPORTS TAB (Báo cáo doanh thu) ===== */}
          {activeTab === 'reports' && <RevenueReport />}

          {/* ===== USERS TAB (Quản lý tài khoản) ===== */}
          {activeTab === 'users' && <AdminUsers />}

          {/* ===== PRODUCTS TAB ===== */}
          {activeTab === 'products' && (
            <div className="admin-section">
              <div className="admin-section__header">
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', flex: 1 }}>
                  <button style={selectedCategory === 'all' ? btnStyle('#FF3B30', '#fff', false) : btnStyle('#333', '#fff', false)} onClick={() => setSelectedCategory('all')}>Tất cả</button>
                  {categories.map(c => (
                    <button key={c.slug} style={selectedCategory === c.slug ? btnStyle('#FF3B30', '#fff', false) : btnStyle('#333', '#fff', false)} onClick={() => setSelectedCategory(c.slug)}>{c.name}</button>
                  ))}
                </div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <span style={{ color: '#666', fontSize: '13px' }}>{filteredStockProducts.length} sản phẩm</span>
                  <button style={btnStyle('#10B981', '#fff', false)} onClick={() => openProductModal(null)}><FaPlus size={12} /> Thêm sản phẩm</button>
                </div>
              </div>
              <table className="admin-table">
                <thead><tr><th>Ảnh</th><th>Tên sản phẩm</th><th>Danh mục</th><th>Giá</th><th>Tồn kho</th><th>Đã bán</th><th>Thao tác</th></tr></thead>
                <tbody>
                  {filteredStockProducts.map(p => (
                    <tr key={p._id}>
                      <td><img src={p.images?.[0]} onError={e => e.target.style.display = 'none'} style={{ width: 40, height: 40, objectFit: 'cover', borderRadius: '6px' }} /></td>
                      <td style={{ fontWeight: 600, maxWidth: 250, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.name}</td>
                      <td style={{ color: '#888' }}>{p.category || '—'}</td>
                      <td style={{ color: '#FF3B30', fontWeight: 700 }}>{formatPrice(p.price)}</td>
                      <td><span style={{ color: p.stock <= 0 ? '#EF4444' : p.stock <= 10 ? '#F59E0B' : '#10B981', fontWeight: 800 }}>{p.stock || 0}</span></td>
                      <td>{p.sold?.toLocaleString() || 0}</td>
                      <td>
                        <div style={{ display: 'flex', gap: 4 }}>
                          <button title="Sửa" onClick={() => openProductModal(p)} style={{ padding: '6px 8px', background: '#252525', border: '1px solid #333', borderRadius: 6, color: '#3B82F6', cursor: 'pointer' }}><FaEdit size={12} /></button>
                          <button title="Xóa" onClick={() => setConfirmDeleteProduct(p)} style={{ padding: '6px 8px', background: '#252525', border: '1px solid #333', borderRadius: 6, color: '#EF4444', cursor: 'pointer' }}><FaTrash size={12} /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {filteredStockProducts.length === 0 && (
                    <tr><td colSpan="7" style={{ textAlign: 'center', color: '#666', padding: '32px' }}>Chưa có sản phẩm nào trong danh mục này</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* ===== ORDERS TAB ===== */}
          {activeTab === 'orders' && (
            <div className="admin-section">
              <div className="admin-section__header">
                <h3>Tất cả đơn hàng ({orders.length})</h3>
                <button style={btnStyle('#333', '#fff', false)} onClick={loadOrders}><FaSync size={12} /> Làm mới</button>
              </div>
              <table className="admin-table">
                <thead><tr><th>Mã đơn</th><th>Khách hàng</th><th>SĐT</th><th>Tổng tiền</th><th>Trạng thái</th><th>Ngày</th></tr></thead>
                <tbody>
                  {orders.map(o => (
                    <tr key={o._id}>
                      <td style={{ color: '#FF3B30', fontWeight: 700 }}>#{String(o._id).slice(-6).toUpperCase()}</td>
                      <td>{o.shipping_info?.name || o.shipping_info?.full_name || '—'}</td>
                      <td>{o.shipping_info?.phone || '—'}</td>
                      <td style={{ fontWeight: 600 }}>{formatPrice(o.total)}</td>
                      <td><StatusBadge status={o.status} /></td>
                      <td style={{ color: '#666', fontSize: '12px' }}>{o.created_at ? new Date(o.created_at).toLocaleDateString('vi-VN') : '—'}</td>
                    </tr>
                  ))}
                  {orders.length === 0 && (
                    <tr><td colSpan="6" style={{ textAlign: 'center', color: '#666', padding: '32px' }}>Chưa có đơn hàng nào</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* ===== STOCK TAB ===== */}
          {activeTab === 'stock' && (
            <>
              <div className="admin-stats" style={{ marginBottom: '20px' }}>
                <div className="admin-stat-card">
                  <div className="admin-stat-card__icon" style={{ background: '#10B98120', color: '#10B981' }}><FaBox /></div>
                  <div>
                    <p className="admin-stat-card__label">Tổng sản phẩm</p>
                    <h3 className="admin-stat-card__value">{stockProducts.length}</h3>
                  </div>
                </div>
                <div className="admin-stat-card">
                  <div className="admin-stat-card__icon" style={{ background: '#EF444420', color: '#EF4444' }}><FaTimes /></div>
                  <div>
                    <p className="admin-stat-card__label">Hết hàng</p>
                    <h3 className="admin-stat-card__value" style={{ color: '#EF4444' }}>{stockProducts.filter(p => p.stock <= 0).length}</h3>
                  </div>
                </div>
                <div className="admin-stat-card">
                  <div className="admin-stat-card__icon" style={{ background: '#F59E0B20', color: '#F59E0B' }}><FaExclamationTriangle style={{ color: '#F59E0B' }} /></div>
                  <div>
                    <p className="admin-stat-card__label">Sắp hết (≤10)</p>
                    <h3 className="admin-stat-card__value" style={{ color: '#F59E0B' }}>{stockProducts.filter(p => p.stock > 0 && p.stock <= 10).length}</h3>
                  </div>
                </div>
              </div>

              <div className="admin-section">
                <div className="admin-section__header">
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                    <FaSearch size={14} style={{ color: '#666' }} />
                    <input
                      placeholder="Tìm sản phẩm..."
                      onChange={e => setStockProducts(e.target.value ? products.filter(p => p.name?.toLowerCase().includes(e.target.value.toLowerCase())) : products)}
                      style={{ background: '#252525', border: '1px solid #333', borderRadius: '8px', padding: '8px 12px', color: '#fff', fontSize: '13px', width: 200 }}
                    />
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button style={btnStyle('#10B981', '#fff', false)} onClick={() => openProductModal(null)}><FaPlus size={12} /> Thêm sản phẩm</button>
                    <button style={btnStyle('#333', '#fff', false)} onClick={() => { loadProducts(); setStockProducts(products) }}><FaSync size={12} /> Làm mới</button>
                  </div>
                </div>
                <table className="admin-table">
                  <thead><tr><th>Ảnh</th><th>Sản phẩm</th><th>Giá</th><th>Tồn kho</th><th>Điều chỉnh</th><th>Thao tác</th></tr></thead>
                  <tbody>
                    {stockProducts.map(p => {
                      const isOut = p.stock <= 0
                      const isLow = p.stock > 0 && p.stock <= 10
                      const isEditing = editingStock[p._id] !== undefined
                      const adj = stockAdjustments[p._id] || 0
                      const msg = stockMsg[p._id]
                      return (
                        <tr key={p._id} style={{ background: isOut ? 'rgba(239,68,68,0.05)' : isLow ? 'rgba(245,158,11,0.05)' : 'transparent' }}>
                          <td><img src={p.images?.[0]} onError={e => e.target.style.display = 'none'} style={{ width: 40, height: 40, objectFit: 'cover', borderRadius: '6px' }} /></td>
                          <td style={{ maxWidth: 200, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.name}</td>
                          <td style={{ fontWeight: 700, color: '#FF3B30' }}>{formatPrice(p.price)}</td>
                          <td>
                            {isEditing ? (
                              <input type="number" value={editingStock[p._id]} min="0"
                                onChange={e => setEditingStock(prev => ({ ...prev, [p._id]: e.target.value }))}
                                style={{ width: 80, padding: '6px', background: '#252525', border: '1px solid #FF3B30', borderRadius: '6px', color: '#fff', textAlign: 'center' }} />
                            ) : (
                              <span style={{ fontWeight: 800, color: isOut ? '#EF4444' : isLow ? '#F59E0B' : '#10B981' }}>{p.stock || 0}</span>
                            )}
                            {isOut && <div style={{ fontSize: 10, color: '#EF4444', fontWeight: 700 }}>HẾT HÀNG</div>}
                            {isLow && !isOut && <div style={{ fontSize: 10, color: '#F59E0B' }}>Sắp hết</div>}
                          </td>
                          <td>
                            <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
                              <button onClick={() => setStockAdjustments(prev => ({ ...prev, [p._id]: (adj || 0) - 1 }))}
                                style={{ width: 26, height: 26, background: '#252525', border: '1px solid #333', borderRadius: 6, color: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                <FaArrowDown size={10} />
                              </button>
                              <input type="number" value={adj || 0} min="0"
                                onChange={e => setStockAdjustments(prev => ({ ...prev, [p._id]: parseInt(e.target.value) || 0 }))}
                                style={{ width: 60, padding: '4px', background: '#252525', border: '1px solid #333', borderRadius: 6, color: adj > 0 ? '#10B981' : adj < 0 ? '#EF4444' : '#fff', textAlign: 'center', fontSize: 13 }} />
                              <button onClick={() => setStockAdjustments(prev => ({ ...prev, [p._id]: (adj || 0) + 1 }))}
                                style={{ width: 26, height: 26, background: '#252525', border: '1px solid #333', borderRadius: 6, color: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                <FaArrowUp size={10} />
                              </button>
                            </div>
                            {adj !== 0 && adj !== undefined && (
                              <button onClick={() => handleAdjustStock(p._id, adj)} disabled={savingStock === p._id}
                                style={{ marginTop: 4, padding: '3px 8px', fontSize: 11, borderRadius: 4, background: adj > 0 ? '#10B981' : '#EF4444', color: '#fff', border: 'none', cursor: 'pointer', width: '100%' }}>
                                {savingStock === p._id ? '...' : `Áp dụng ${adj > 0 ? '+' : ''}${adj}`}
                              </button>
                            )}
                          </td>
                          <td>
                            <div style={{ display: 'flex', gap: 4 }}>
                              {isEditing ? (
                                <>
                                  <button onClick={() => handleUpdateStock(p._id)} disabled={savingStock === p._id}
                                    style={{ padding: '4px 10px', background: '#10B981', color: '#fff', border: 'none', borderRadius: 6, fontSize: 12, cursor: 'pointer' }}>
                                    {savingStock === p._id ? '...' : 'Lưu'}
                                  </button>
                                  <button onClick={() => { const n = { ...editingStock }; delete n[p._id]; setEditingStock(n) }}
                                    style={{ padding: '4px 10px', background: '#333', color: '#fff', border: 'none', borderRadius: 6, fontSize: 12, cursor: 'pointer' }}>Hủy</button>
                                </>
                              ) : (
                                <button onClick={() => setEditingStock(prev => ({ ...prev, [p._id]: p.stock }))}
                                  style={{ padding: '4px 10px', background: '#333', color: '#fff', border: 'none', borderRadius: 6, fontSize: 12, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4 }}>
                                  <FaEdit size={10} /> Sửa
                                </button>
                              )}
                            </div>
                            {msg && <div style={{ marginTop: 4, fontSize: 11, color: msg.type === 'success' ? '#10B981' : '#EF4444', fontWeight: 600 }}>{msg.text}</div>}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {/* ===== COUPONS TAB ===== */}
          {activeTab === 'coupons' && (
            <div className="admin-section">
              <div className="admin-section__header">
                <h3>Danh sách mã giảm giá ({coupons.total})</h3>
                <button style={btnStyle('#333', '#fff', false)} onClick={() => dispatch(fetchCoupons({ limit: 50 }))}><FaSync size={12} /> Làm mới</button>
              </div>
              {loading.coupons ? (
                <div style={{ textAlign: 'center', padding: '60px', color: '#666' }}>Đang tải...</div>
              ) : coupons.list.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '60px', color: '#666' }}>Chưa có mã giảm giá nào</div>
              ) : (
                <>
                  <table className="admin-table">
                    <thead><tr><th>Mã</th><th>Mô tả</th><th>Giảm</th><th>Đơn tối thiểu</th><th>Giới hạn</th><th>Sử dụng</th><th>Hết hạn</th><th>Trạng thái</th><th>Thao tác</th></tr></thead>
                    <tbody>
                      {coupons.list.map(c => (
                        <tr key={c._id}>
                          <td><span style={{ background: '#252525', padding: '4px 8px', borderRadius: 6, fontWeight: 800, color: '#FF3B30', fontSize: 13 }}>{c.code}</span></td>
                          <td style={{ maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.description || '—'}</td>
                          <td style={{ fontWeight: 700, color: '#10B981' }}>
                            {c.discount_type === 'percent' ? `${c.discount_value}%` : formatPrice(c.discount_value)}
                            {c.max_discount ? ` (max ${formatPrice(c.max_discount)})` : ''}
                          </td>
                          <td style={{ color: '#888' }}>{c.min_order_value ? formatPrice(c.min_order_value) : '—'}</td>
                          <td style={{ color: '#888' }}>{c.usage_limit || '∞'}</td>
                          <td><span style={{ fontWeight: 700 }}>{c.usage_count || 0}</span> / {c.usage_limit || '∞'}</td>
                          <td style={{ color: '#888', fontSize: '12px' }}>{c.expires_at ? new Date(c.expires_at).toLocaleDateString('vi-VN') : 'Không giới hạn'}</td>
                          <td><StatusBadge status={c.is_active ? 'active' : 'inactive'} /></td>
                          <td>
                            <div style={{ display: 'flex', gap: 4 }}>
                              <button onClick={() => dispatch(toggleCoupon(c._id))} style={{ ...btnStyle('#333', '#fff', false), color: c.is_active ? '#F59E0B' : '#10B981' }}>
                                {c.is_active ? <FaToggleOff size={16} /> : <FaToggleOn size={16} />}
                              </button>
                              <button onClick={() => openCouponModal(c)} style={btnStyle('#3B82F620', '#3B82F6', false)}><FaEdit size={11} /></button>
                              <button onClick={() => { if (confirm('Xóa mã này?')) dispatch(deleteCoupon(c._id)) }} style={btnStyle('#EF444420', '#EF4444', false)}><FaTrash size={11} /></button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <Pagination page={coupons.page} pages={coupons.pages} onPageChange={p => dispatch(fetchCoupons({ limit: 50, page: p }))} />
                </>
              )}
            </div>
          )}

          {/* ===== REVIEWS TAB ===== */}
          {activeTab === 'reviews' && (
            <div className="admin-section">
              <div className="admin-section__header">
                <h3>Đánh giá sản phẩm ({reviews.total})</h3>
                <button style={btnStyle('#333', '#fff', false)} onClick={() => dispatch(fetchReviews({ limit: 20 }))}><FaSync size={12} /> Làm mới</button>
              </div>
              {loading.reviews ? (
                <div style={{ textAlign: 'center', padding: '60px', color: '#666' }}>Đang tải...</div>
              ) : reviews.list.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '60px', color: '#666' }}>Chưa có đánh giá nào</div>
              ) : (
                <>
                  <table className="admin-table">
                    <thead><tr><th>Sản phẩm</th><th>Khách hàng</th><th>Rating</th><th>Bình luận</th><th>Trạng thái</th><th>Thao tác</th></tr></thead>
                    <tbody>
                      {reviews.list.map(r => (
                        <tr key={r._id}>
                          <td style={{ maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontWeight: 600 }}>{r.product_name || '—'}</td>
                          <td>{r.user_name || 'Khách hàng'}</td>
                          <td>
                            <div style={{ display: 'flex', gap: 2 }}>
                              {[1,2,3,4,5].map(s => (
                                <FaStar key={s} size={12} style={{ color: s <= r.rating ? '#F59E0B' : '#333' }} />
                              ))}
                            </div>
                          </td>
                          <td style={{ maxWidth: 250, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: '#999', fontSize: 12 }}>{r.comment || '—'}</td>
                          <td><StatusBadge status={r.is_approved} /></td>
                          <td>
                            <div style={{ display: 'flex', gap: 4 }}>
                              {r.is_approved ? (
                                <button onClick={() => dispatch(rejectReview(r._id))} style={btnStyle('#F59E0B20', '#F59E0B', false)}><FaTimes size={11} /></button>
                              ) : (
                                <button onClick={() => dispatch(approveReview(r._id))} style={btnStyle('#10B98120', '#10B981', false)}><FaCheck size={11} /></button>
                              )}
                              <button onClick={() => { if (confirm('Xóa đánh giá?')) dispatch(deleteReviewAdmin(r._id)) }} style={btnStyle('#EF444420', '#EF4444', false)}><FaTrash size={11} /></button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <Pagination page={reviews.page} pages={reviews.pages} onPageChange={p => dispatch(fetchReviews({ limit: 20, page: p }))} />
                </>
              )}
            </div>
          )}

        </div>
      </main>

      {/* ===== MODALS ===== */}

      {/* Product Modal (Add/Edit) */}
      <Modal isOpen={showProductModal} onClose={() => setShowProductModal(false)} title={editingProduct ? 'Sửa sản phẩm' : 'Thêm sản phẩm mới'} width={700}>
        <form onSubmit={handleSaveProduct}>
          <div style={{ display: 'grid', gap: '14px' }}>
            <div>
              <label style={{ display: 'block', marginBottom: 6, color: '#999', fontSize: 12 }}>Tên sản phẩm *</label>
              <input className="form-input" value={productForm.name} onChange={e => setProductForm(p => ({ ...p, name: e.target.value }))} placeholder="VD: iPhone 15 Pro Max" />
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: 6, color: '#999', fontSize: 12 }}>Mô tả</label>
              <textarea className="form-input" rows={3} value={productForm.description} onChange={e => setProductForm(p => ({ ...p, description: e.target.value }))} placeholder="Mô tả chi tiết sản phẩm..." />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div>
                <label style={{ display: 'block', marginBottom: 6, color: '#999', fontSize: 12 }}>Danh mục *</label>
                <select className="form-input" value={productForm.category_id} onChange={e => setProductForm(p => ({ ...p, category_id: e.target.value }))}>
                  <option value="">-- Chọn danh mục --</option>
                  {allCategories.map(c => (
                    <option key={c._id} value={c._id}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: 6, color: '#999', fontSize: 12 }}>Thương hiệu</label>
                <input className="form-input" value={productForm.brand} onChange={e => setProductForm(p => ({ ...p, brand: e.target.value }))} placeholder="VD: Apple, Samsung..." />
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
              <div>
                <label style={{ display: 'block', marginBottom: 6, color: '#999', fontSize: 12 }}>Giá bán (VND) *</label>
                <input className="form-input" type="number" value={productForm.price} onChange={e => setProductForm(p => ({ ...p, price: e.target.value }))} placeholder="0" />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: 6, color: '#999', fontSize: 12 }}>Giá gốc (VND)</label>
                <input className="form-input" type="number" value={productForm.original_price} onChange={e => setProductForm(p => ({ ...p, original_price: e.target.value }))} placeholder="Để trống = giá bán" />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: 6, color: '#999', fontSize: 12 }}>Tồn kho</label>
                <input className="form-input" type="number" min="0" value={productForm.stock} onChange={e => setProductForm(p => ({ ...p, stock: e.target.value }))} placeholder="0" />
              </div>
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: 6, color: '#999', fontSize: 12 }}>URL ảnh (mỗi dòng 1 ảnh)</label>
              <textarea className="form-input" rows={2} value={productForm.images} onChange={e => setProductForm(p => ({ ...p, images: e.target.value }))} placeholder="https://example.com/image1.jpg&#10;https://example.com/image2.jpg" />
            </div>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
              <input type="checkbox" checked={productForm.is_featured} onChange={e => setProductForm(p => ({ ...p, is_featured: e.target.checked }))} />
              <span style={{ color: '#ccc', fontSize: 13 }}>Đánh dấu là sản phẩm nổi bật</span>
            </label>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 8 }}>
              <button type="button" onClick={() => setShowProductModal(false)} style={btnStyle('#333', '#fff', false)}>Hủy</button>
              <button type="submit" disabled={savingProduct} style={btnStyle(savingProduct ? '#666' : '#10B981', '#fff', savingProduct)}>
                {savingProduct ? 'Đang lưu...' : (editingProduct ? 'Cập nhật' : 'Thêm mới')}
              </button>
            </div>
          </div>
        </form>
      </Modal>

      {/* Confirm Delete Product */}
      <Modal isOpen={!!confirmDeleteProduct} onClose={() => setConfirmDeleteProduct(null)} title="Xác nhận xóa sản phẩm" width={420}>
        {confirmDeleteProduct && (
          <div>
            <p style={{ color: '#ccc', marginBottom: 16 }}>
              Bạn có chắc muốn xóa sản phẩm <strong style={{ color: '#fff' }}>"{confirmDeleteProduct.name}"</strong>?
              <br /><span style={{ color: '#EF4444', fontSize: 12 }}>Hành động này không thể hoàn tác.</span>
            </p>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button onClick={() => setConfirmDeleteProduct(null)} style={btnStyle('#333', '#fff', false)}>Hủy</button>
              <button onClick={() => handleDeleteProduct(confirmDeleteProduct)} style={btnStyle('#EF4444', '#fff', false)}>
                <FaTrash size={12} /> Xóa vĩnh viễn
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Coupon Modal */}
      <Modal isOpen={showCouponModal} onClose={() => setShowCouponModal(false)} title={editingCoupon ? 'Sửa mã giảm giá' : 'Thêm mã giảm giá'} width={550}>
        <form onSubmit={handleSaveCoupon}>
          <div style={{ display: 'grid', gap: '16px' }}>
            <div>
              <label style={{ display: 'block', marginBottom: 6, color: '#999', fontSize: 12 }}>Mã coupon *</label>
              <input className="form-input" value={couponForm.code} onChange={e => setCouponForm(p => ({ ...p, code: e.target.value.toUpperCase() }))} placeholder="VD: SUMMER2026" />
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: 6, color: '#999', fontSize: 12 }}>Mô tả</label>
              <input className="form-input" value={couponForm.description} onChange={e => setCouponForm(p => ({ ...p, description: e.target.value }))} placeholder="Mô tả mã giảm giá" />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div>
                <label style={{ display: 'block', marginBottom: 6, color: '#999', fontSize: 12 }}>Loại giảm</label>
                <select className="form-input" value={couponForm.discount_type} onChange={e => setCouponForm(p => ({ ...p, discount_type: e.target.value }))}>
                  <option value="percent">Phần trăm (%)</option>
                  <option value="fixed">Số tiền (VND)</option>
                </select>
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: 6, color: '#999', fontSize: 12 }}>Giá trị *</label>
                <input className="form-input" type="number" value={couponForm.discount_value} onChange={e => setCouponForm(p => ({ ...p, discount_value: e.target.value }))} placeholder={couponForm.discount_type === 'percent' ? '10' : '50000'} />
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div>
                <label style={{ display: 'block', marginBottom: 6, color: '#999', fontSize: 12 }}>Giảm tối đa (VND)</label>
                <input className="form-input" type="number" value={couponForm.max_discount} onChange={e => setCouponForm(p => ({ ...p, max_discount: e.target.value }))} placeholder="VD: 100000" />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: 6, color: '#999', fontSize: 12 }}>Đơn tối thiểu (VND)</label>
                <input className="form-input" type="number" value={couponForm.min_order_value} onChange={e => setCouponForm(p => ({ ...p, min_order_value: e.target.value }))} placeholder="VD: 200000" />
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div>
                <label style={{ display: 'block', marginBottom: 6, color: '#999', fontSize: 12 }}>Số lần sử dụng</label>
                <input className="form-input" type="number" value={couponForm.usage_limit} onChange={e => setCouponForm(p => ({ ...p, usage_limit: e.target.value }))} placeholder="Không giới hạn" />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: 6, color: '#999', fontSize: 12 }}>Trạng thái</label>
                <select className="form-input" value={couponForm.is_active ? 'true' : 'false'} onChange={e => setCouponForm(p => ({ ...p, is_active: e.target.value === 'true' }))}>
                  <option value="true">Bật</option>
                  <option value="false">Tắt</option>
                </select>
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div>
                <label style={{ display: 'block', marginBottom: 6, color: '#999', fontSize: 12 }}>Ngày bắt đầu</label>
                <input className="form-input" type="datetime-local" value={couponForm.starts_at} onChange={e => setCouponForm(p => ({ ...p, starts_at: e.target.value }))} />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: 6, color: '#999', fontSize: 12 }}>Ngày hết hạn</label>
                <input className="form-input" type="datetime-local" value={couponForm.expires_at} onChange={e => setCouponForm(p => ({ ...p, expires_at: e.target.value }))} />
              </div>
            </div>
            <button type="submit" className="btn btn-primary" style={{ width: '100%', background: '#FF3B30', border: 'none', borderRadius: '8px', padding: '12px', fontSize: '14px' }}>
              {editingCoupon ? 'Cập nhật mã' : 'Tạo mã giảm giá'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Toast */}
      {toast && (
        <div style={{
          position: 'fixed', bottom: 24, right: 24, zIndex: 9999,
          background: toast.type === 'error' ? '#EF4444' : '#10B981',
          color: '#fff', padding: '12px 20px', borderRadius: '10px',
          fontWeight: 600, fontSize: 13, boxShadow: '0 4px 20px rgba(0,0,0,0.3)',
          animation: 'slideIn 0.3s ease'
        }}>
          {toast.msg}
        </div>
      )}
    </div>
  )
}

export default AdminDashboard
