import React, { useState, useEffect } from 'react'
import { FaSearch, FaFilter, FaBox, FaTruck, FaCheck, FaTimes, FaEye, FaChevronLeft, FaChevronRight } from 'react-icons/fa'
import './AdminOrders.css'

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

const getStatusInfo = (status) => {
  const statusMap = {
    'pending': { label: 'Chờ xác nhận', color: '#F59E0B', bg: 'rgba(245, 158, 11, 0.1)' },
    'confirmed': { label: 'Đã xác nhận', color: '#3B82F6', bg: 'rgba(59, 130, 246, 0.1)' },
    'processing': { label: 'Đang xử lý', color: '#8B5CF6', bg: 'rgba(139, 92, 246, 0.1)' },
    'shipping': { label: 'Đang giao', color: '#06B6D4', bg: 'rgba(6, 182, 212, 0.1)' },
    'delivered': { label: 'Hoàn thành', color: '#10B981', bg: 'rgba(16, 185, 129, 0.1)' },
    'cancelled': { label: 'Đã hủy', color: '#EF4444', bg: 'rgba(239, 68, 68, 0.1)' }
  }
  return statusMap[status] || statusMap['pending']
}

const AdminOrders = () => {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedOrder, setSelectedOrder] = useState(null)
  const [filter, setFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [updating, setUpdating] = useState(false)

  useEffect(() => {
    fetchOrders()
  }, [filter, page])

  const fetchOrders = async () => {
    setLoading(true)
    try {
      const token = localStorage.getItem('token')
      if (!token) {
        window.location.href = '/login'
        return
      }

      let url = `${API_URL}/admin/orders?page=${page}&limit=10`
      if (filter !== 'all') {
        url += `&status=${filter}`
      }

      const res = await fetch(url, {
        headers: { 'Authorization': `Bearer ${token}` }
      })

      if (!res.ok) {
        if (res.status === 403) {
          alert('Bạn không có quyền truy cập trang này')
          window.location.href = '/'
          return
        }
        throw new Error('Failed to fetch orders')
      }

      const data = await res.json()
      setOrders(data.orders || [])
      setTotalPages(data.pages || 1)
    } catch (error) {
      console.error('Error:', error)
    }
    setLoading(false)
  }

  const updateOrderStatus = async (orderId, newStatus) => {
    setUpdating(true)
    try {
      const token = localStorage.getItem('token')
      const res = await fetch(`${API_URL}/admin/orders/${orderId}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ status: newStatus })
      })

      if (res.ok) {
        fetchOrders()
        if (selectedOrder?._id === orderId) {
          setSelectedOrder({ ...selectedOrder, status: newStatus })
        }
      } else {
        alert('Có lỗi xảy ra')
      }
    } catch (error) {
      alert('Có lỗi xảy ra')
    }
    setUpdating(false)
  }

  const filteredOrders = orders.filter(order => {
    if (!search) return true
    const searchLower = search.toLowerCase()
    return (
      order._id?.toLowerCase().includes(searchLower) ||
      order.shipping_info?.name?.toLowerCase().includes(searchLower) ||
      order.shipping_info?.phone?.includes(searchLower)
    )
  })

  return (
    <div className="admin-orders">
      <div className="admin-orders__header">
        <h1>Quản lý đơn hàng</h1>
        <p>Theo dõi và cập nhật trạng thái đơn hàng</p>
      </div>

      <div className="admin-orders__toolbar">
        <div className="admin-orders__search">
          <FaSearch />
          <input
            type="text"
            placeholder="Tìm theo mã đơn, tên, SĐT..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="admin-orders__filters">
          <button
            className={`admin-orders__filter ${filter === 'all' ? 'active' : ''}`}
            onClick={() => { setFilter('all'); setPage(1); }}
          >
            Tất cả
          </button>
          <button
            className={`admin-orders__filter ${filter === 'pending' ? 'active' : ''}`}
            onClick={() => { setFilter('pending'); setPage(1); }}
          >
            Chờ xác nhận
          </button>
          <button
            className={`admin-orders__filter ${filter === 'processing' ? 'active' : ''}`}
            onClick={() => { setFilter('processing'); setPage(1); }}
          >
            Đang xử lý
          </button>
          <button
            className={`admin-orders__filter ${filter === 'shipping' ? 'active' : ''}`}
            onClick={() => { setFilter('shipping'); setPage(1); }}
          >
            Đang giao
          </button>
          <button
            className={`admin-orders__filter ${filter === 'delivered' ? 'active' : ''}`}
            onClick={() => { setFilter('delivered'); setPage(1); }}
          >
            Hoàn thành
          </button>
        </div>
      </div>

      {loading ? (
        <div className="admin-orders__loading">
          <div className="admin-spinner"></div>
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="admin-orders__empty">
          <FaBox />
          <p>Không có đơn hàng nào</p>
        </div>
      ) : (
        <>
          <div className="admin-orders__table">
            <table>
              <thead>
                <tr>
                  <th>Mã đơn</th>
                  <th>Khách hàng</th>
                  <th>Sản phẩm</th>
                  <th>Tổng tiền</th>
                  <th>Trạng thái</th>
                  <th>Ngày đặt</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {filteredOrders.map(order => {
                  const statusInfo = getStatusInfo(order.status)
                  return (
                    <tr key={order._id}>
                      <td className="order-id">#{order._id?.slice(-8).toUpperCase()}</td>
                      <td>
                        <div className="customer-info">
                          <strong>{order.shipping_info?.name}</strong>
                          <span>{order.shipping_info?.phone}</span>
                        </div>
                      </td>
                      <td>{order.items?.length || 0} sản phẩm</td>
                      <td className="price">{formatPrice(order.total)}</td>
                      <td>
                        <span
                          className="status-badge"
                          style={{ color: statusInfo.color, background: statusInfo.bg }}
                        >
                          {statusInfo.label}
                        </span>
                      </td>
                      <td>{formatDate(order.created_at)}</td>
                      <td>
                        <button
                          className="btn-view"
                          onClick={() => setSelectedOrder(order)}
                        >
                          <FaEye /> Xem
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="admin-orders__pagination">
              <button
                disabled={page === 1}
                onClick={() => setPage(page - 1)}
              >
                <FaChevronLeft />
              </button>
              <span>Trang {page} / {totalPages}</span>
              <button
                disabled={page === totalPages}
                onClick={() => setPage(page + 1)}
              >
                <FaChevronRight />
              </button>
            </div>
          )}
        </>
      )}

      {selectedOrder && (
        <div className="admin-orders__modal" onClick={() => setSelectedOrder(null)}>
          <div className="admin-orders__modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="admin-orders__modal-header">
              <h2>Chi tiết đơn hàng #{selectedOrder._id?.slice(-8).toUpperCase()}</h2>
              <button onClick={() => setSelectedOrder(null)}>&times;</button>
            </div>

            <div className="admin-orders__modal-body">
              <div className="modal-section">
                <h3>Trạng thái đơn hàng</h3>
                <div className="status-actions">
                  <button
                    className={`status-btn ${selectedOrder.status === 'pending' ? 'active' : ''}`}
                    style={{ '--status-color': '#F59E0B' }}
                    onClick={() => updateOrderStatus(selectedOrder._id, 'pending')}
                    disabled={updating}
                  >
                    <FaClock /> Chờ xác nhận
                  </button>
                  <button
                    className={`status-btn ${selectedOrder.status === 'confirmed' ? 'active' : ''}`}
                    style={{ '--status-color': '#3B82F6' }}
                    onClick={() => updateOrderStatus(selectedOrder._id, 'confirmed')}
                    disabled={updating}
                  >
                    <FaCheck /> Đã xác nhận
                  </button>
                  <button
                    className={`status-btn ${selectedOrder.status === 'processing' ? 'active' : ''}`}
                    style={{ '--status-color': '#8B5CF6' }}
                    onClick={() => updateOrderStatus(selectedOrder._id, 'processing')}
                    disabled={updating}
                  >
                    <FaBox /> Đang xử lý
                  </button>
                  <button
                    className={`status-btn ${selectedOrder.status === 'shipping' ? 'active' : ''}`}
                    style={{ '--status-color': '#06B6D4' }}
                    onClick={() => updateOrderStatus(selectedOrder._id, 'shipping')}
                    disabled={updating}
                  >
                    <FaTruck /> Đang giao
                  </button>
                  <button
                    className={`status-btn ${selectedOrder.status === 'delivered' ? 'active' : ''}`}
                    style={{ '--status-color': '#10B981' }}
                    onClick={() => updateOrderStatus(selectedOrder._id, 'delivered')}
                    disabled={updating}
                  >
                    <FaCheck /> Hoàn thành
                  </button>
                  <button
                    className={`status-btn cancel ${selectedOrder.status === 'cancelled' ? 'active' : ''}`}
                    style={{ '--status-color': '#EF4444' }}
                    onClick={() => updateOrderStatus(selectedOrder._id, 'cancelled')}
                    disabled={updating}
                  >
                    <FaTimes /> Hủy đơn
                  </button>
                </div>
              </div>

              <div className="modal-section">
                <h3>Thông tin khách hàng</h3>
                <p><strong>Người nhận:</strong> {selectedOrder.shipping_info?.name}</p>
                <p><strong>Điện thoại:</strong> {selectedOrder.shipping_info?.phone}</p>
                <p><strong>Địa chỉ:</strong> {selectedOrder.shipping_info?.address}, {selectedOrder.shipping_info?.district}, {selectedOrder.shipping_info?.city}</p>
                {selectedOrder.shipping_info?.note && (
                  <p><strong>Ghi chú:</strong> {selectedOrder.shipping_info.note}</p>
                )}
              </div>

              <div className="modal-section">
                <h3>Thanh toán</h3>
                <p>
                  {selectedOrder.payment_method === 'cod' ? '💵 Thanh toán khi nhận hàng (COD)' :
                   selectedOrder.payment_method === 'bank' ? '🏦 Chuyển khoản ngân hàng' :
                   selectedOrder.payment_method === 'vnpay' ? '📱 VNPay' : '📱 MoMo'}
                </p>
              </div>

              <div className="modal-section">
                <h3>Sản phẩm</h3>
                <div className="modal-items">
                  {selectedOrder.items?.map((item, idx) => (
                    <div key={idx} className="modal-item">
                      <img src={item.image || 'https://via.placeholder.com/50'} alt={item.name} />
                      <div className="modal-item-info">
                        <span className="modal-item-name">{item.name}</span>
                        <span className="modal-item-qty">x{item.quantity}</span>
                      </div>
                      <strong>{formatPrice(item.price * item.quantity)}</strong>
                    </div>
                  ))}
                </div>
              </div>

              <div className="modal-section modal-totals">
                <div className="modal-row">
                  <span>Tạm tính</span>
                  <span>{formatPrice(selectedOrder.subtotal)}</span>
                </div>
                <div className="modal-row">
                  <span>Phí vận chuyển</span>
                  <span>{selectedOrder.shipping === 0 ? 'Miễn phí' : formatPrice(selectedOrder.shipping)}</span>
                </div>
                {selectedOrder.discount > 0 && (
                  <div className="modal-row discount">
                    <span>Giảm giá</span>
                    <span>-{formatPrice(selectedOrder.discount)}</span>
                  </div>
                )}
                <div className="modal-row total">
                  <span>Tổng cộng</span>
                  <strong>{formatPrice(selectedOrder.total)}</strong>
                </div>
              </div>

              <div className="modal-section">
                <h3>Ngày đặt</h3>
                <p>{formatDate(selectedOrder.created_at)}</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default AdminOrders
