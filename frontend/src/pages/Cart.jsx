import React, { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { FaTrash, FaMinus, FaPlus, FaArrowRight, FaStore, FaCheck } from 'react-icons/fa'
import './Cart.css'

import API_URL from '../config'

const formatPrice = (price) => {
  return new Intl.NumberFormat('vi-VN').format(price) + ' đ'
}

const Cart = () => {
  const navigate = useNavigate()
  const [cartItems, setCartItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState(false)

  const getAuthHeaders = () => {
    const token = localStorage.getItem('token')
    return {
      'Content-Type': 'application/json',
      'Authorization': token ? `Bearer ${token}` : '',
    }
  }

  const fetchCart = useCallback(async () => {
    try {
      const token = localStorage.getItem('token')
      if (!token) {
        setCartItems([])
        setLoading(false)
        return
      }
      const res = await fetch(`${API_URL}/cart`, { headers: getAuthHeaders() })
      if (!res.ok) throw new Error('Failed to fetch cart')
      const data = await res.json()
      setCartItems(data.cart?.items || [])
    } catch (err) {
      console.error('Error fetching cart:', err)
      setCartItems([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchCart()
  }, [fetchCart])

  const updateQuantity = async (productId, newQuantity) => {
    if (newQuantity < 1) {
      removeItem(productId)
      return
    }
    setUpdating(true)
    try {
      const res = await fetch(`${API_URL}/cart/update`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({ product_id: productId, quantity: newQuantity }),
      })
      if (!res.ok) {
        const err = await res.json()
        alert(err.error || 'Có lỗi xảy ra')
        return
      }
      const data = await res.json()
      setCartItems(data.cart?.items || [])
    } catch (err) {
      console.error('Error updating quantity:', err)
    } finally {
      setUpdating(false)
    }
  }

  const removeItem = async (productId) => {
    setUpdating(true)
    try {
      const res = await fetch(`${API_URL}/cart/remove/${productId}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      })
      if (!res.ok) {
        const err = await res.json()
        alert(err.error || 'Có lỗi xảy ra')
        return
      }
      const data = await res.json()
      setCartItems(data.cart?.items || [])
    } catch (err) {
      console.error('Error removing item:', err)
    } finally {
      setUpdating(false)
    }
  }

  const clearCart = async () => {
    if (!window.confirm('Bạn có chắc muốn xóa toàn bộ giỏ hàng?')) return
    setUpdating(true)
    try {
      const res = await fetch(`${API_URL}/cart/clear`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      })
      if (!res.ok) throw new Error('Failed to clear cart')
      setCartItems([])
    } catch (err) {
      console.error('Error clearing cart:', err)
    } finally {
      setUpdating(false)
    }
  }

  const subtotal = cartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0)
  const shipping = subtotal >= 500000 ? 0 : 35000
  const discount = subtotal >= 1000000 ? Math.floor(subtotal * 0.05) : 0
  const total = subtotal + shipping - discount

  if (loading) {
    return (
      <div className="ecom-cart">
        <div className="ecom-cart__loading">
          <div className="ecom-spinner"></div>
        </div>
      </div>
    )
  }

  const token = localStorage.getItem('token')

  if (cartItems.length === 0) {
    return (
      <div className="ecom-cart">
        <div className="ecom-cart__empty">
          <div className="ecom-cart__empty-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
          <h2>Giỏ hàng của bạn đang trống</h2>
          {!token && <p>Vui lòng đăng nhập để xem giỏ hàng</p>}
          {token && <p>Hãy thêm sản phẩm vào giỏ hàng</p>}
          <button onClick={() => navigate('/products')} className="ecom-cart__empty-btn">
            Tiếp tục mua sắm
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="ecom-cart">
      <div className="ecom-cart__container">

        {/* Header */}
        <div className="ecom-cart__header">
          <h1>Giỏ hàng</h1>
          <span>{cartItems.length} sản phẩm</span>
        </div>

        <div className="ecom-cart__main">

          {/* Products */}
          <div className="ecom-cart__products">
            <div className="ecom-cart__products-header">
              <span className="col-product">Sản phẩm</span>
              <span className="col-price">Đơn giá</span>
              <span className="col-qty">Số lượng</span>
              <span className="col-total">Thành tiền</span>
              <span className="col-action">Thao tác</span>
            </div>

            {updating && (
              <div className="ecom-cart__updating-bar">
                <div className="ecom-spinner small"></div>
                <span>Đang cập nhật...</span>
              </div>
            )}

            {cartItems.map((item) => {
              const itemId = item.product_id || item._id || item.id
              const itemImage = item.image || item.images?.[0]
              const discountPct = item.original_price ? Math.round((item.original_price - item.price) / item.original_price * 100) : 0
              const itemStock = item.stock || 0
              const isOutOfStock = itemStock <= 0
              const isLowStock = itemStock > 0 && itemStock <= 5

              return (
                <div key={itemId} className={`ecom-cart__item ${isOutOfStock ? 'out-of-stock' : ''}`}>
                  <div className="col-product">
                    <div className="ecom-cart__item-img" onClick={() => navigate(`/product/${itemId}`)}>
                      <img
                        src={itemImage || `https://via.placeholder.com/80x80/f0f0f0/999?text=IMG`}
                        alt={item.name}
                      />
                      {discountPct > 0 && <span className="ecom-cart__item-badge">-{discountPct}%</span>}
                    </div>
                    <div className="ecom-cart__item-info">
                      <h3 onClick={() => navigate(`/product/${itemId}`)}>{item.name}</h3>
                      <span className="ecom-cart__item-cat">{item.category_name}</span>
                      {isOutOfStock && (
                        <span className="ecom-cart__stock-warning">Sản phẩm đã hết hàng</span>
                      )}
                      {isLowStock && !isOutOfStock && (
                        <span className="ecom-cart__stock-warning low">Chỉ còn {itemStock} sản phẩm trong kho</span>
                      )}
                    </div>
                  </div>

                  <div className="col-price">
                    <span className="ecom-cart__price">{formatPrice(item.price)}</span>
                    {item.original_price > item.price && (
                      <span className="ecom-cart__price-old">{formatPrice(item.original_price)}</span>
                    )}
                  </div>

                  <div className="col-qty">
                    <div className="ecom-cart__qty">
                      <button onClick={() => updateQuantity(itemId, item.quantity - 1)} disabled={updating || isOutOfStock}>
                        <FaMinus size={10} />
                      </button>
                      <input
                        type="number"
                        value={item.quantity}
                        onChange={(e) => {
                          const val = parseInt(e.target.value) || 1
                          if (isOutOfStock) return
                          updateQuantity(itemId, val)
                        }}
                        min="1"
                        max={itemStock}
                        disabled={updating || isOutOfStock}
                      />
                      <button onClick={() => updateQuantity(itemId, item.quantity + 1)} disabled={updating || isOutOfStock || item.quantity >= itemStock}>
                        <FaPlus size={10} />
                      </button>
                    </div>
                    {isOutOfStock && (
                      <button
                        className="ecom-cart__remove-oos"
                        onClick={() => removeItem(itemId)}
                      >
                        Xóa khỏi giỏ
                      </button>
                    )}
                  </div>

                  <div className="col-total">
                    <span className="ecom-cart__total">{formatPrice(item.price * item.quantity)}</span>
                  </div>

                  <div className="col-action">
                    <button className="ecom-cart__delete" onClick={() => removeItem(itemId)} disabled={updating}>
                      <FaTrash size={14} />
                    </button>
                  </div>
                </div>
              )
            })}

            <div className="ecom-cart__products-footer">
              <button onClick={clearCart} className="ecom-cart__clear" disabled={updating}>
                Xóa tất cả
              </button>
              <button onClick={() => navigate('/products')} className="ecom-cart__continue">
                + Thêm sản phẩm
              </button>
            </div>
          </div>

          {/* Summary */}
          <div className="ecom-cart__summary">
            <div className="ecom-cart__summary-card">
              <div className="ecom-cart__summary-header">
                <FaStore />
                <span>Thanh toán</span>
              </div>

              <div className="ecom-cart__summary-row">
                <span>Tạm tính ({cartItems.length} sản phẩm)</span>
                <span>{formatPrice(subtotal)}</span>
              </div>

              <div className="ecom-cart__summary-row">
                <span>Phí vận chuyển</span>
                <span className={shipping === 0 ? 'free' : ''}>
                  {shipping === 0 ? 'Miễn phí' : formatPrice(shipping)}
                </span>
              </div>

              {discount > 0 && (
                <div className="ecom-cart__summary-row discount">
                  <span>Giảm giá</span>
                  <span>-{formatPrice(discount)}</span>
                </div>
              )}

              {subtotal < 500000 && (
                <div className="ecom-cart__summary-tip">
                  <span>🎁</span>
                  <span>Mua thêm {formatPrice(500000 - subtotal)} để miễn phí vận chuyển</span>
                </div>
              )}

              <div className="ecom-cart__summary-total">
                <span>Tổng cộng</span>
                <span className="ecom-cart__summary-total-price">{formatPrice(total)}</span>
              </div>

              {cartItems.some(item => (item.stock || 0) <= 0) && (
                <div className="ecom-cart__oos-notice">
                  Một số sản phẩm đã hết hàng. Vui lòng xóa trước khi thanh toán.
                </div>
              )}

              <button
                className="ecom-cart__summary-btn"
                onClick={() => navigate('/checkout')}
                disabled={cartItems.some(item => (item.stock || 0) <= 0)}
              >
                Thanh toán ngay <FaArrowRight size={14} />
              </button>

              <div className="ecom-cart__summary-benefits">
                <div className="ecom-cart__benefit">
                  <FaCheck size={12} />
                  <span>Miễn phí đổi trả 7 ngày</span>
                </div>
                <div className="ecom-cart__benefit">
                  <FaCheck size={12} />
                  <span>Hàng chính hãng 100%</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Cart
