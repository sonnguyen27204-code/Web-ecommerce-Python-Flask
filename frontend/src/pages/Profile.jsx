import React, { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { FaUser, FaMapMarkerAlt, FaLock, FaEdit, FaTrash, FaPlus, FaCheck, FaTimes, FaChevronRight, FaBox, FaClock, FaTruck, FaCheckCircle, FaChartLine } from 'react-icons/fa'
import { addressService } from '../services/api'
import './Profile.css'

import API_URL from '../config'

const formatPrice = (price) => {
  return new Intl.NumberFormat('vi-VN').format(price) + ' đ'
}

const formatDate = (dateString) => {
  if (!dateString) return ''
  const date = new Date(dateString)
  return date.toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
}

const getStatusSteps = (status) => {
  const allSteps = [
    { key: 'pending', label: 'Đặt hàng', icon: FaBox },
    { key: 'confirmed', label: 'Xác nhận', icon: FaCheck },
    { key: 'processing', label: 'Xử lý', icon: FaBox },
    { key: 'shipping', label: 'Giao hàng', icon: FaTruck },
    { key: 'delivered', label: 'Hoàn thành', icon: FaCheckCircle }
  ]
  
  const statusOrder = ['pending', 'confirmed', 'processing', 'shipping', 'delivered', 'cancelled']
  const currentIndex = statusOrder.indexOf(status)
  
  return allSteps.map((step, index) => ({
    ...step,
    completed: index < currentIndex,
    active: statusOrder[index] === status,
    cancelled: status === 'cancelled'
  }))
}

const Profile = () => {
  const navigate = useNavigate()
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('info')
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState(null)

  const [formData, setFormData] = useState({
    username: '',
    email: '',
    full_name: '',
    phone: '',
  })

  const [addresses, setAddresses] = useState([])
  const [showAddressForm, setShowAddressForm] = useState(false)
  const [newAddress, setNewAddress] = useState({
    name: '',
    phone: '',
    address: '',
    city: '',
    district: '',
    is_default: false
  })

  const [orders, setOrders] = useState([])
  const [ordersLoading, setOrdersLoading] = useState(false)
  const [selectedOrder, setSelectedOrder] = useState(null)
  const [updatingStatus, setUpdatingStatus] = useState(null)

  useEffect(() => {
    fetchProfile()
  }, [])

  useEffect(() => {
    if (activeTab === 'orders' && user) {
      fetchOrders()
    }
  }, [activeTab, user])

  const fetchProfile = async () => {
    setLoading(true)
    try {
      const token = localStorage.getItem('token')
      if (!token) {
        navigate('/login')
        return
      }

      const res = await fetch(`${API_URL}/users/profile`, {
        headers: { 'Authorization': `Bearer ${token}` }
      })

      if (!res.ok) {
        navigate('/login')
        return
      }

      const data = await res.json()
      setUser(data.user)
      setFormData({
        username: data.user.username || '',
        email: data.user.email || '',
        full_name: data.user.full_name || '',
        phone: data.user.phone || '',
      })

      // Lấy addresses từ collection riêng
      try {
        const addrRes = await addressService.getAll()
        setAddresses(addrRes.data.addresses || [])
      } catch {
        setAddresses([])
      }
    } catch (error) {
      console.error('Error:', error)
    }
    setLoading(false)
  }

  const fetchOrders = async () => {
    setOrdersLoading(true)
    try {
      const token = localStorage.getItem('token')
      // Nếu là Admin, dùng API admin để lấy tất cả đơn
      // Nếu là user thường, dùng API thường để lấy đơn của họ
      const url = user?.role === 'admin' 
        ? `${API_URL}/admin/orders` 
        : `${API_URL}/orders`
      
      const res = await fetch(url, {
        headers: { 'Authorization': `Bearer ${token}` }
      })

      if (res.ok) {
        const data = await res.json()
        setOrders(data.orders || [])
      }
    } catch (error) {
      console.error('Error:', error)
    }
    setOrdersLoading(false)
  }

  const handleInputChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value })
  }

  const saveProfile = async (e) => {
    e.preventDefault()
    setSaving(true)
    setMessage(null)

    try {
      const token = localStorage.getItem('token')
      const res = await fetch(`${API_URL}/users/profile`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(formData)
      })

      const data = await res.json()

      if (res.ok) {
        setUser(data.user)
        localStorage.setItem('user', JSON.stringify(data.user))
        setMessage({ type: 'success', text: 'Cập nhật thông tin thành công!' })
      } else {
        setMessage({ type: 'error', text: data.error || 'Có lỗi xảy ra' })
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Không thể kết nối server' })
    }
    setSaving(false)

    setTimeout(() => setMessage(null), 3000)
  }

  const handleNewAddressChange = (e) => {
    setNewAddress({ ...newAddress, [e.target.name]: e.target.value })
  }

  const addAddress = async () => {
    if (!newAddress.name || !newAddress.phone || !newAddress.address) {
      setMessage({ type: 'error', text: 'Vui lòng điền đầy đủ thông tin' })
      return
    }

    setSaving(true)
    try {
      const res = await addressService.create({
        name: newAddress.name,
        phone: newAddress.phone,
        address: newAddress.address,
        city: newAddress.city,
        district: newAddress.district,
        is_default: newAddress.is_default,
      })

      if (res.status === 201 || res.status === 200) {
        // Reload all addresses
        const addrRes = await addressService.getAll()
        setAddresses(addrRes.data.addresses || [])
        setNewAddress({ name: '', phone: '', address: '', city: '', district: '', is_default: false })
        setShowAddressForm(false)
        setMessage({ type: 'success', text: 'Thêm địa chỉ thành công!' })
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Có lỗi xảy ra' })
    }
    setSaving(false)
    setTimeout(() => setMessage(null), 3000)
  }

  const deleteAddress = async (addressId) => {
    setSaving(true)
    try {
      const res = await addressService.delete(addressId)

      if (res.status === 200) {
        // Reload all addresses
        const addrRes = await addressService.getAll()
        setAddresses(addrRes.data.addresses || [])
        setMessage({ type: 'success', text: 'Xóa địa chỉ thành công!' })
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Có lỗi xảy ra' })
    }
    setSaving(false)
    setTimeout(() => setMessage(null), 3000)
  }

  const setDefaultAddress = async (addressId) => {
    try {
      const res = await addressService.setDefault(addressId)

      if (res.status === 200) {
        const addrRes = await addressService.getAll()
        setAddresses(addrRes.data.addresses || [])
      }
    } catch (error) {
      console.error('Error:', error)
    }
  }

  const updateOrderStatus = async (orderId, newStatus) => {
    setUpdatingStatus(orderId)
    try {
      const token = localStorage.getItem('token')
      
      // Dùng API admin để cập nhật (vì user thường không có quyền)
      const res = await fetch(`${API_URL}/admin/orders/${orderId}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ status: newStatus })
      })

      if (res.ok) {
        // Cập nhật local state
        setOrders(orders.map(o => o._id === orderId ? { ...o, status: newStatus } : o))
        if (selectedOrder?._id === orderId) {
          setSelectedOrder({ ...selectedOrder, status: newStatus })
        }
        setMessage({ type: 'success', text: 'Cập nhật trạng thái thành công!' })
      } else if (res.status === 403) {
        setMessage({ type: 'error', text: 'Bạn cần quyền Admin để cập nhật trạng thái' })
      } else {
        setMessage({ type: 'error', text: 'Có lỗi xảy ra' })
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Có lỗi xảy ra' })
    }
    setUpdatingStatus(null)
    setTimeout(() => setMessage(null), 3000)
  }

  const getStatusLabel = (status) => {
    const labels = {
      'pending': { text: 'Chờ xác nhận', color: '#F59E0B' },
      'confirmed': { text: 'Đã xác nhận', color: '#3B82F6' },
      'processing': { text: 'Đang xử lý', color: '#8B5CF6' },
      'shipping': { text: 'Đang giao hàng', color: '#06B6D4' },
      'delivered': { text: 'Hoàn thành', color: '#10B981' },
      'cancelled': { text: 'Đã hủy', color: '#EF4444' }
    }
    return labels[status] || labels['pending']
  }

  const isAdmin = user?.role === 'admin'

  if (loading) {
    return (
      <div className="profile-page">
        <div className="profile-loading">
          <div className="profile-spinner"></div>
        </div>
      </div>
    )
  }

  return (
    <div className="profile-page">
      <div className="profile-container">
        
        <div className="profile-sidebar">
          <div className="profile-sidebar__user">
            <div className="profile-sidebar__avatar">
              {user?.full_name?.charAt(0) || user?.username?.charAt(0) || 'U'}
            </div>
            <div className="profile-sidebar__info">
              <h3>{user?.full_name || user?.username}</h3>
              <span>{user?.email}</span>
              {isAdmin && <span className="admin-badge">Admin</span>}
            </div>
          </div>
          
          <nav className="profile-sidebar__nav">
            <button 
              className={`profile-sidebar__link ${activeTab === 'info' ? 'active' : ''}`}
              onClick={() => setActiveTab('info')}
            >
              <FaUser /> Thông tin cá nhân
            </button>
            <button 
              className={`profile-sidebar__link ${activeTab === 'address' ? 'active' : ''}`}
              onClick={() => setActiveTab('address')}
            >
              <FaMapMarkerAlt /> Địa chỉ giao hàng
            </button>
            <button 
              className={`profile-sidebar__link ${activeTab === 'orders' ? 'active' : ''}`}
              onClick={() => setActiveTab('orders')}
            >
              <FaBox /> Lịch sử đơn hàng
            </button>
            <button 
              className={`profile-sidebar__link ${activeTab === 'password' ? 'active' : ''}`}
              onClick={() => setActiveTab('password')}
            >
              <FaLock /> Đổi mật khẩu
            </button>
            {isAdmin && (
              <>
                <div className="profile-sidebar__divider" />
                <Link to="/admin" className="profile-sidebar__link profile-sidebar__link--admin">
                  <FaChartLine /> Admin Panel
                </Link>
              </>
            )}
          </nav>
        </div>

        <div className="profile-main">
          
          {message && (
            <div className={`profile-message ${message.type}`}>
              {message.type === 'success' ? <FaCheck /> : <FaTimes />}
              {message.text}
            </div>
          )}

          {/* Tab: Thông tin cá nhân */}
          {activeTab === 'info' && (
            <div className="profile-section">
              <div className="profile-section__header">
                <h2>Thông tin cá nhân</h2>
                <p>Quản lý thông tin cá nhân của bạn</p>
              </div>
              
              <form onSubmit={saveProfile} className="profile-form">
                <div className="profile-form__row">
                  <div className="profile-form__group">
                    <label>Tên đăng nhập</label>
                    <input type="text" name="username" value={formData.username} onChange={handleInputChange} disabled />
                  </div>
                  <div className="profile-form__group">
                    <label>Email</label>
                    <input type="email" name="email" value={formData.email} onChange={handleInputChange} />
                  </div>
                </div>
                
                <div className="profile-form__row">
                  <div className="profile-form__group">
                    <label>Họ và tên</label>
                    <input type="text" name="full_name" value={formData.full_name} onChange={handleInputChange} placeholder="Nhập họ và tên" />
                  </div>
                  <div className="profile-form__group">
                    <label>Số điện thoại</label>
                    <input type="tel" name="phone" value={formData.phone} onChange={handleInputChange} placeholder="Nhập số điện thoại" />
                  </div>
                </div>
                
                <div className="profile-form__actions">
                  <button type="submit" className="profile-btn profile-btn__primary" disabled={saving}>
                    {saving ? 'Đang lưu...' : 'Lưu thay đổi'}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Tab: Địa chỉ */}
          {activeTab === 'address' && (
            <div className="profile-section">
              <div className="profile-section__header profile-section__header--flex">
                <div>
                  <h2>Địa chỉ giao hàng</h2>
                  <p>Quản lý địa chỉ nhận hàng của bạn</p>
                </div>
                <button className="profile-btn profile-btn__outline" onClick={() => setShowAddressForm(!showAddressForm)}>
                  <FaPlus /> Thêm địa chỉ mới
                </button>
              </div>

              {showAddressForm && (
                <div className="profile-address-form">
                  <h3>Thêm địa chỉ mới</h3>
                  <div className="profile-form__row">
                    <div className="profile-form__group">
                      <label>Tên người nhận</label>
                      <input type="text" name="name" value={newAddress.name} onChange={handleNewAddressChange} placeholder="VD: Nguyễn Văn A" />
                    </div>
                    <div className="profile-form__group">
                      <label>Số điện thoại</label>
                      <input type="tel" name="phone" value={newAddress.phone} onChange={handleNewAddressChange} placeholder="VD: 0912345678" />
                    </div>
                  </div>
                  <div className="profile-form__group">
                    <label>Địa chỉ</label>
                    <input type="text" name="address" value={newAddress.address} onChange={handleNewAddressChange} placeholder="VD: 123 Đường ABC, Phường XYZ" />
                  </div>
                  <div className="profile-form__row">
                    <div className="profile-form__group">
                      <label>Tỉnh/Thành phố</label>
                      <input type="text" name="city" value={newAddress.city} onChange={handleNewAddressChange} placeholder="VD: TP.HCM" />
                    </div>
                    <div className="profile-form__group">
                      <label>Quận/Huyện</label>
                      <input type="text" name="district" value={newAddress.district} onChange={handleNewAddressChange} placeholder="VD: Quận 1" />
                    </div>
                  </div>
                  <label className="profile-checkbox">
                    <input type="checkbox" checked={newAddress.is_default} onChange={(e) => setNewAddress({...newAddress, is_default: e.target.checked})} />
                    <span>Đặt làm địa chỉ mặc định</span>
                  </label>
                  <div className="profile-form__actions">
                    <button type="button" className="profile-btn profile-btn__outline" onClick={() => setShowAddressForm(false)}>Hủy</button>
                    <button type="button" className="profile-btn profile-btn__primary" onClick={addAddress} disabled={saving}>
                      {saving ? 'Đang lưu...' : 'Lưu địa chỉ'}
                    </button>
                  </div>
                </div>
              )}

              <div className="profile-addresses">
                {addresses.length === 0 ? (
                  <div className="profile-empty">
                    <FaMapMarkerAlt />
                    <p>Chưa có địa chỉ nào</p>
                    <span>Thêm địa chỉ để việc đặt hàng nhanh hơn</span>
                  </div>
                ) : (
                  addresses.map(addr => (
                    <div key={addr._id} className={`profile-address ${addr.is_default ? 'default' : ''}`}>
                      {addr.is_default && <span className="profile-address__badge">Mặc định</span>}
                      <div className="profile-address__info">
                        <h4>{addr.name}</h4>
                        <p>{addr.phone}</p>
                        <p>{addr.address}{addr.district ? `, ${addr.district}` : ''}{addr.city ? `, ${addr.city}` : ''}</p>
                      </div>
                      <div className="profile-address__actions">
                        {!addr.is_default && (
                          <button onClick={() => setDefaultAddress(addr._id)}>Đặt làm mặc định</button>
                        )}
                        <button onClick={() => deleteAddress(addr._id)} className="delete"><FaTrash /></button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* Tab: Lịch sử đơn hàng */}
          {activeTab === 'orders' && (
            <div className="profile-section">
              <div className="profile-section__header">
                <h2>Lịch sử đơn hàng</h2>
                <p>Theo dõi và quản lý đơn hàng của bạn</p>
              </div>

              {ordersLoading ? (
                <div className="profile-orders-loading">
                  <div className="profile-spinner"></div>
                </div>
              ) : orders.length === 0 ? (
                <div className="profile-empty">
                  <FaBox />
                  <p>Chưa có đơn hàng nào</p>
                  <span>Hãy đặt hàng để xem lịch sử tại đây</span>
                  <Link to="/products" className="profile-btn profile-btn__primary">Mua sắm ngay</Link>
                </div>
              ) : (
                <div className="profile-orders">
                  {orders.map(order => {
                    const statusInfo = getStatusLabel(order.status)
                    const steps = getStatusSteps(order.status)
                    return (
                      <div key={order._id} className="profile-order-card">
                        <div className="profile-order-card__header">
                          <div className="profile-order-card__info">
                            <span className="profile-order-card__id">#{order._id?.slice(-8).toUpperCase()}</span>
                            <span className="profile-order-card__date">{formatDate(order.created_at)}</span>
                          </div>
                          <span className="profile-order-card__status" style={{ color: statusInfo.color, background: `${statusInfo.color}20` }}>
                            {statusInfo.text}
                          </span>
                        </div>

                        <div className="profile-order-card__items">
                          {order.items?.slice(0, 2).map((item, idx) => (
                            <div key={idx} className="profile-order-card__item">
                              <img src={item.image || 'https://via.placeholder.com/60'} alt={item.name} />
                              <span className="profile-order-card__item-name">{item.name}</span>
                              <span>x{item.quantity}</span>
                              <strong>{formatPrice(item.price)}</strong>
                            </div>
                          ))}
                          {order.items?.length > 2 && (
                            <div className="profile-order-card__more">+{order.items.length - 2} sản phẩm khác</div>
                          )}
                        </div>

                        {/* Tracking Progress */}
                        <div className="profile-order-card__tracking">
                          <div className="tracking-steps">
                            {steps.map((step, idx) => {
                              const Icon = step.icon
                              return (
                                <div key={step.key} className={`tracking-step ${step.completed ? 'completed' : ''} ${step.active ? 'active' : ''} ${step.cancelled ? 'cancelled' : ''}`}>
                                  <div className="tracking-step__icon">
                                    {step.completed ? <FaCheck /> : <Icon />}
                                  </div>
                                  <span className="tracking-step__label">{step.label}</span>
                                  {idx < steps.length - 1 && <div className="tracking-step__line"></div>}
                                </div>
                              )
                            })}
                          </div>
                        </div>

                        {/* Nút cập nhật trạng thái (chỉ Admin mới thấy) */}
                        {isAdmin && (
                          <div className="profile-order-card__actions">
                            {order.user_name && (
                              <span className="customer-name">
                                <FaUser /> {order.user_name}
                              </span>
                            )}
                            <span className="admin-label">Cập nhật:</span>
                            <select
                              value={order.status}
                              onChange={(e) => updateOrderStatus(order._id, e.target.value)}
                              disabled={updatingStatus === order._id}
                              className="status-select"
                            >
                              <option value="pending">🟡 Chờ xác nhận</option>
                              <option value="confirmed">🔵 Đã xác nhận</option>
                              <option value="processing">🟣 Đang xử lý</option>
                              <option value="shipping">🔵 Đang giao hàng</option>
                              <option value="delivered">🟢 Hoàn thành</option>
                              <option value="cancelled">🔴 Hủy đơn</option>
                            </select>
                          </div>
                        )}

                        <div className="profile-order-card__footer">
                          <div className="profile-order-card__shipping">
                            <span>Giao đến:</span>
                            <span>{order.shipping_info?.address}, {order.shipping_info?.district}</span>
                          </div>
                          <div className="profile-order-card__total">
                            <span>Tổng:</span>
                            <strong>{formatPrice(order.total)}</strong>
                          </div>
                        </div>

                        <button className="profile-order-card__view" onClick={() => setSelectedOrder(order)}>
                          Xem chi tiết <FaChevronRight />
                        </button>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )}

          {/* Tab: Đổi mật khẩu */}
          {activeTab === 'password' && (
            <div className="profile-section">
              <div className="profile-section__header">
                <h2>Đổi mật khẩu</h2>
                <p>Thay đổi mật khẩu để bảo mật tài khoản</p>
              </div>
              
              <form className="profile-form" onSubmit={(e) => { e.preventDefault(); setMessage({ type: 'success', text: 'Tính năng đang phát triển!' }); }}>
                <div className="profile-form__group">
                  <label>Mật khẩu hiện tại</label>
                  <input type="password" placeholder="Nhập mật khẩu hiện tại" />
                </div>
                <div className="profile-form__group">
                  <label>Mật khẩu mới</label>
                  <input type="password" placeholder="Nhập mật khẩu mới" />
                </div>
                <div className="profile-form__group">
                  <label>Xác nhận mật khẩu mới</label>
                  <input type="password" placeholder="Nhập lại mật khẩu mới" />
                </div>
                <div className="profile-form__actions">
                  <button type="submit" className="profile-btn profile-btn__primary">Đổi mật khẩu</button>
                </div>
              </form>
            </div>
          )}
        </div>

        {/* Order Detail Modal */}
        {selectedOrder && (
          <div className="profile-modal" onClick={() => setSelectedOrder(null)}>
            <div className="profile-modal__content" onClick={(e) => e.stopPropagation()}>
              <div className="profile-modal__header">
                <h2>Chi tiết đơn hàng #{selectedOrder._id?.slice(-8).toUpperCase()}</h2>
                <button onClick={() => setSelectedOrder(null)}>&times;</button>
              </div>

              <div className="profile-modal__status" style={{ color: getStatusLabel(selectedOrder.status).color }}>
                {getStatusLabel(selectedOrder.status).text}
              </div>

              {/* Nút cập nhật trạng thái trong modal (chỉ Admin) */}
              {isAdmin && (
                <div className="profile-modal__actions">
                  <label>Cập nhật trạng thái:</label>
                  <select
                    value={selectedOrder.status}
                    onChange={(e) => updateOrderStatus(selectedOrder._id, e.target.value)}
                    disabled={updatingStatus === selectedOrder._id}
                    className="status-select status-select--modal"
                  >
                    <option value="pending">🟡 Chờ xác nhận</option>
                    <option value="confirmed">🔵 Đã xác nhận</option>
                    <option value="processing">🟣 Đang xử lý</option>
                    <option value="shipping">🔵 Đang giao hàng</option>
                    <option value="delivered">🟢 Hoàn thành</option>
                    <option value="cancelled">🔴 Hủy đơn</option>
                  </select>
                </div>
              )}

              <div className="profile-modal__section">
                <h3>Địa chỉ giao hàng</h3>
                <p><strong>Người nhận:</strong> {selectedOrder.shipping_info?.name}</p>
                <p><strong>SDT:</strong> {selectedOrder.shipping_info?.phone}</p>
                <p><strong>Địa chỉ:</strong> {selectedOrder.shipping_info?.address}, {selectedOrder.shipping_info?.district}, {selectedOrder.shipping_info?.city}</p>
              </div>

              <div className="profile-modal__section">
                <h3>Phương thức thanh toán</h3>
                <p>{selectedOrder.payment_method === 'cod' ? 'Thanh toán khi nhận hàng (COD)' : 
                    selectedOrder.payment_method === 'bank' ? 'Chuyển khoản ngân hàng' :
                    selectedOrder.payment_method === 'vnpay' ? 'VNPay' : 'MoMo'}</p>
              </div>

              <div className="profile-modal__section">
                <h3>Sản phẩm</h3>
                {selectedOrder.items?.map((item, idx) => (
                  <div key={idx} className="profile-modal__item">
                    <img src={item.image || 'https://via.placeholder.com/60'} alt={item.name} />
                    <div className="profile-modal__item-info">
                      <span>{item.name}</span>
                      <span>x{item.quantity}</span>
                    </div>
                    <strong>{formatPrice(item.price * item.quantity)}</strong>
                  </div>
                ))}
              </div>

              <div className="profile-modal__totals">
                <div className="profile-modal__row">
                  <span>Tạm tính</span>
                  <span>{formatPrice(selectedOrder.subtotal)}</span>
                </div>
                <div className="profile-modal__row">
                  <span>Phí vận chuyển</span>
                  <span>{selectedOrder.shipping === 0 ? 'Miễn phí' : formatPrice(selectedOrder.shipping)}</span>
                </div>
                {selectedOrder.discount > 0 && (
                  <div className="profile-modal__row discount">
                    <span>Giảm giá</span>
                    <span>-{formatPrice(selectedOrder.discount)}</span>
                  </div>
                )}
                <div className="profile-modal__total">
                  <span>Tổng cộng</span>
                  <strong>{formatPrice(selectedOrder.total)}</strong>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default Profile
