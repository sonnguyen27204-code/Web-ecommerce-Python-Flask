import React, { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { FaBox, FaClock, FaCheck, FaTruck, FaTimes, FaEye, FaChevronRight } from 'react-icons/fa'
import './Orders.css'

import API_URL from '../config'

const formatPrice = (price) => {
  return new Intl.NumberFormat('vi-VN').format(price) + ' đ'
}

const getStatusInfo = (status) => {
  const statusMap = {
    'pending': { label: 'Chờ xác nhận', color: '#F59E0B', icon: <FaClock /> },
    'confirmed': { label: 'Đã xác nhận', color: '#3B82F6', icon: <FaCheck /> },
    'processing': { label: 'Đang xử lý', color: '#8B5CF6', icon: <FaBox /> },
    'shipping': { label: 'Đang giao hàng', color: '#06B6D4', icon: <FaTruck /> },
    'delivered': { label: 'Đã giao hàng', color: '#10B981', icon: <FaCheck /> },
    'cancelled': { label: 'Đã hủy', color: '#EF4444', icon: <FaTimes /> }
  }
  return statusMap[status] || statusMap['pending']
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

const Orders = () => {
  const navigate = useNavigate()
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [selectedOrder, setSelectedOrder] = useState(null)
  const [filter, setFilter] = useState('all')

  useEffect(() => {
    fetchOrders()
  }, [])

  const fetchOrders = async () => {
    setLoading(true)
    try {
      const token = localStorage.getItem('token')
      if (!token) {
        navigate('/login')
        return
      }

      const res = await fetch(`${API_URL}/orders`, {
        headers: { 'Authorization': `Bearer ${token}` }
      })

      if (!res.ok) {
        if (res.status === 401) {
          navigate('/login')
          return
        }
        throw new Error('Failed to fetch orders')
      }

      const data = await res.json()
      setOrders(data.orders || [])
    } catch (error) {
      console.error('Error:', error)
      setError('Không thể tải lịch sử đơn hàng')
    }
    setLoading(false)
  }

  const filteredOrders = orders.filter(order => {
    if (filter === 'all') return true
    return order.status === filter
  })

  if (loading) {
    return (
      <div className="orders-page">
        <div className="orders-loading">
          <div className="orders-spinner"></div>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="orders-page">
        <div className="orders-container">
          <div className="orders-error">
            <p>{error}</p>
            <button onClick={fetchOrders}>Thử lại</button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="orders-page">
      <div className="orders-container">
        <div className="orders-header">
          <h1>Lịch sử đặt hàng</h1>
          <p>Xem và theo dõi tất cả đơn hàng của bạn</p>
        </div>

        <div className="orders-filters">
          <button className={`orders-filter ${filter === 'all' ? 'active' : ''}`} onClick={() => setFilter('all')}>
            Tất cả ({orders.length})
          </button>
          <button className={`orders-filter ${filter === 'pending' ? 'active' : ''}`} onClick={() => setFilter('pending')}>
            Chờ xác nhận
          </button>
          <button className={`orders-filter ${filter === 'shipping' ? 'active' : ''}`} onClick={() => setFilter('shipping')}>
            Đang giao
          </button>
          <button className={`orders-filter ${filter === 'delivered' ? 'active' : ''}`} onClick={() => setFilter('delivered')}>
            Đã giao
          </button>
        </div>

        {filteredOrders.length === 0 ? (
          <div className="orders-empty">
            <FaBox size={64} />
            <h2>Chưa có đơn hàng nào</h2>
            <p>Hãy đặt hàng để xem lịch sử tại đây</p>
            <Link to="/products" className="orders-btn orders-btn__primary">
              Mua sắm ngay
            </Link>
          </div>
        ) : (
          <div className="orders-list">
            {filteredOrders.map(order => {
              const statusInfo = getStatusInfo(order.status)
              return (
                <div key={order._id} className="orders-card">
                  <div className="orders-card__header">
                    <div className="orders-card__info">
                      <span className="orders-card__id">#{order._id?.slice(-8).toUpperCase()}</span>
                      <span className="orders-card__date">{formatDate(order.created_at)}</span>
                    </div>
                    <div className="orders-card__status" style={{ color: statusInfo.color }}>
                      {statusInfo.icon}
                      <span>{statusInfo.label}</span>
                    </div>
                  </div>

                  <div className="orders-card__items">
                    {order.items?.slice(0, 3).map((item, idx) => (
                      <div key={idx} className="orders-card__item">
                        <img src={item.image || 'https://via.placeholder.com/60'} alt={item.name} />
                        <span className="orders-card__item-name">{item.name}</span>
                        <span className="orders-card__item-qty">x{item.quantity}</span>
                        <span className="orders-card__item-price">{formatPrice(item.price)}</span>
                      </div>
                    ))}
                    {order.items?.length > 3 && (
                      <div className="orders-card__more">
                        +{order.items.length - 3} sản phẩm khác
                      </div>
                    )}
                  </div>

                  <div className="orders-card__footer">
                    <div className="orders-card__shipping">
                      <span>Giao đến:</span>
                      <span>{order.shipping_info?.address}, {order.shipping_info?.district}, {order.shipping_info?.city}</span>
                    </div>
                    <div className="orders-card__total">
                      <span>Tổng cộng:</span>
                      <strong>{formatPrice(order.total)}</strong>
                    </div>
                  </div>

                  <button className="orders-card__view" onClick={() => setSelectedOrder(order)}>
                    <FaEye /> Xem chi tiết <FaChevronRight />
                  </button>
                </div>
              )
            })}
          </div>
        )}

        {selectedOrder && (
          <div className="orders-modal" onClick={() => setSelectedOrder(null)}>
            <div className="orders-modal__content" onClick={(e) => e.stopPropagation()}>
              <div className="orders-modal__header">
                <h2>Chi tiết đơn hàng #{selectedOrder._id?.slice(-8).toUpperCase()}</h2>
                <button onClick={() => setSelectedOrder(null)}>&times;</button>
              </div>

              <div className="orders-modal__status" style={{ color: getStatusInfo(selectedOrder.status).color }}>
                {getStatusInfo(selectedOrder.status).icon}
                <span>{getStatusInfo(selectedOrder.status).label}</span>
              </div>

              <div className="orders-modal__section">
                <h3>Thông tin giao hàng</h3>
                <p><strong>Người nhận:</strong> {selectedOrder.shipping_info?.name}</p>
                <p><strong>SDT:</strong> {selectedOrder.shipping_info?.phone}</p>
                <p><strong>Địa chỉ:</strong> {selectedOrder.shipping_info?.address}, {selectedOrder.shipping_info?.district}, {selectedOrder.shipping_info?.city}</p>
                {selectedOrder.shipping_info?.note && <p><strong>Ghi chú:</strong> {selectedOrder.shipping_info.note}</p>}
              </div>

              <div className="orders-modal__section">
                <h3>Phương thức thanh toán</h3>
                <p>{selectedOrder.payment_method === 'cod' ? 'Thanh toán khi nhận hàng (COD)' : 
                    selectedOrder.payment_method === 'bank' ? 'Chuyển khoản ngân hàng' :
                    selectedOrder.payment_method === 'vnpay' ? 'VNPay' : 'MoMo'}</p>
              </div>

              <div className="orders-modal__section">
                <h3>Sản phẩm</h3>
                {selectedOrder.items?.map((item, idx) => (
                  <div key={idx} className="orders-modal__item">
                    <img src={item.image || 'https://via.placeholder.com/60'} alt={item.name} />
                    <div className="orders-modal__item-info">
                      <span>{item.name}</span>
                      <span>x{item.quantity}</span>
                    </div>
                    <strong>{formatPrice(item.price * item.quantity)}</strong>
                  </div>
                ))}
              </div>

              <div className="orders-modal__totals">
                <div className="orders-modal__row">
                  <span>Tạm tính</span>
                  <span>{formatPrice(selectedOrder.subtotal)}</span>
                </div>
                <div className="orders-modal__row">
                  <span>Phí vận chuyển</span>
                  <span>{selectedOrder.shipping === 0 ? 'Miễn phí' : formatPrice(selectedOrder.shipping)}</span>
                </div>
                {selectedOrder.discount > 0 && (
                  <div className="orders-modal__row discount">
                    <span>Giảm giá</span>
                    <span>-{formatPrice(selectedOrder.discount)}</span>
                  </div>
                )}
                <div className="orders-modal__total">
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

export default Orders
