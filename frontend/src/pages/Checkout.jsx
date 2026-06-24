import React, { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { FaMapMarkerAlt, FaCreditCard, FaMoneyBill, FaWallet, FaCheck, FaTruck, FaShieldAlt, FaLock, FaChevronRight, FaChevronLeft, FaBox, FaTag, FaTimes, FaCheckCircle, FaExclamationCircle } from 'react-icons/fa'
import { addressService, couponService } from '../services/api'
import API_URL from '../config'
import './Checkout.css'

const formatPrice = (price) => {
  return new Intl.NumberFormat('vi-VN').format(price) + ' đ'
}

const getExpectedDelivery = () => {
  const today = new Date()
  const minDate = new Date(today)
  minDate.setDate(today.getDate() + 3)
  const maxDate = new Date(today)
  maxDate.setDate(today.getDate() + 7)
  const options = { day: 'numeric', month: 'short' }
  return `${minDate.toLocaleDateString('vi-VN', options)} - ${maxDate.toLocaleDateString('vi-VN', options)}`
}

const Checkout = () => {
  const navigate = useNavigate()
  const [cartItems, setCartItems] = useState([])
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [processing, setProcessing] = useState(false)
  const [orderSuccess, setOrderSuccess] = useState(false)
  const [orderId, setOrderId] = useState('')
  const [step, setStep] = useState(1)

  const [shippingInfo, setShippingInfo] = useState({
    name: '',
    phone: '',
    address: '',
    city: '',
    district: '',
    note: ''
  })

  const [paymentMethod, setPaymentMethod] = useState('cod')

  const [savedAddresses, setSavedAddresses] = useState([])
  const [selectedAddressId, setSelectedAddressId] = useState('')

  // Voucher state
  const [couponInput, setCouponInput] = useState('')
  const [appliedCoupon, setAppliedCoupon] = useState(null)
  const [couponLoading, setCouponLoading] = useState(false)
  const [couponError, setCouponError] = useState('')

  useEffect(() => {
    loadData()
  }, [])

  const getAuthHeaders = () => {
    const token = localStorage.getItem('token')
    return {
      'Content-Type': 'application/json',
      'Authorization': token ? `Bearer ${token}` : '',
    }
  }

  const loadData = async () => {
    setLoading(true)
    const token = localStorage.getItem('token')

    if (token) {
      try {
        const res = await fetch(`${API_URL}/cart`, { headers: getAuthHeaders() })
        if (res.ok) {
          const data = await res.json()
          setCartItems(data.cart?.items || [])
        } else {
          setCartItems([])
        }
      } catch {
        setCartItems([])
      }

      // Fetch user profile
      try {
        const profileRes = await fetch(`${API_URL}/users/profile`, {
          headers: { 'Authorization': `Bearer ${token}` }
        })
        if (profileRes.ok) {
          const profileData = await profileRes.json()
          setUser(profileData.user)
        }
      } catch {
        // ignore
      }

      // Fetch saved addresses from addresses collection
      try {
        const addrRes = await addressService.getAll()
        const addresses = addrRes.data.addresses || []
        setSavedAddresses(addresses)

        const defaultAddr = addresses.find(a => a.is_default) || addresses[0]
        if (defaultAddr) {
          setSelectedAddressId(defaultAddr._id || '')
          setShippingInfo({
            name: defaultAddr.name || user?.full_name || '',
            phone: defaultAddr.phone || '',
            address: defaultAddr.address || '',
            city: defaultAddr.city || '',
            district: defaultAddr.district || '',
            note: ''
          })
        } else {
          setShippingInfo({
            name: user?.full_name || '',
            phone: user?.phone || '',
            address: '',
            city: '',
            district: '',
            note: ''
          })
        }
      } catch {
        // no addresses yet
        setSavedAddresses([])
      }
    } else {
      setCartItems([])
    }
    setLoading(false)
  }

  const handleSelectAddress = (addressId) => {
    setSelectedAddressId(addressId)
    if (!addressId) {
      // "Nhập địa chỉ mới"
      setShippingInfo({
        name: user?.full_name || '',
        phone: user?.phone || '',
        address: '',
        city: '',
        district: '',
        note: ''
      })
      return
    }
    const addr = savedAddresses.find(a => (a.id || a._id) === addressId)
    if (addr) {
      setShippingInfo({
        name: addr.name || user?.full_name || '',
        phone: addr.phone || '',
        address: addr.address || '',
        city: addr.city || '',
        district: addr.district || '',
        note: ''
      })
    }
  }

  const handleInputChange = (e) => {
    setShippingInfo({ ...shippingInfo, [e.target.name]: e.target.value })
  }

  const handleApplyCoupon = async () => {
    if (!couponInput.trim()) {
      setCouponError('Vui lòng nhập mã voucher')
      return
    }
    setCouponLoading(true)
    setCouponError('')
    try {
      const res = await couponService.validate(couponInput.trim().toUpperCase())
      if (res.data.valid) {
        setAppliedCoupon(res.data.coupon)
        setCouponError('')
      }
    } catch (e) {
      setAppliedCoupon(null)
      setCouponError(e.response?.data?.error || 'Mã voucher không hợp lệ')
    } finally {
      setCouponLoading(false)
    }
  }

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null)
    setCouponInput('')
    setCouponError('')
  }

  const subtotal = cartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0)
  const shipping = subtotal >= 500000 ? 0 : 35000

  // Tính discount từ voucher (ưu tiên) hoặc auto-discount
  let autoDiscount = subtotal >= 1000000 ? Math.floor(subtotal * 0.05) : 0
  let voucherDiscount = 0
  if (appliedCoupon) {
    if (subtotal < (appliedCoupon.min_order_value || 0)) {
      voucherDiscount = 0
    } else if (appliedCoupon.discount_type === 'percent') {
      voucherDiscount = Math.floor(subtotal * appliedCoupon.discount_value / 100)
      if (appliedCoupon.max_discount && voucherDiscount > appliedCoupon.max_discount) {
        voucherDiscount = appliedCoupon.max_discount
      }
    } else if (appliedCoupon.discount_type === 'fixed') {
      voucherDiscount = appliedCoupon.discount_value
    }
    if (voucherDiscount > subtotal) voucherDiscount = subtotal
  }
  const discount = appliedCoupon ? voucherDiscount : autoDiscount
  const total = subtotal + shipping - discount
  const canProceedStep1 = shippingInfo.name && shippingInfo.phone && shippingInfo.address

  const handleNextStep = () => {
    if (step === 1 && canProceedStep1) setStep(2)
    else if (step === 2) setStep(3)
  }

  const handlePrevStep = () => {
    if (step > 1) setStep(step - 1)
  }

  const handlePlaceOrder = async () => {
    setProcessing(true)

    try {
      const orderData = {
        items: cartItems.map(item => ({
          product_id: item.product_id || item._id || item.id,
          name: item.name,
          price: item.price,
          quantity: item.quantity,
          image: item.image || ''
        })),
        subtotal,
        shipping,
        discount,
        total,
        coupon_code: appliedCoupon ? appliedCoupon.code : null,
        shipping_info: {
          name: shippingInfo.name,
          phone: shippingInfo.phone,
          address: shippingInfo.address,
          city: shippingInfo.city,
          district: shippingInfo.district,
          note: shippingInfo.note
        },
        payment_method: paymentMethod
      }

      const token = localStorage.getItem('token')

      if (token) {
        const res = await fetch(`${API_URL}/orders`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify(orderData)
        })

        if (res.status === 409) {
          // Stock error — reload cart and show message
          const errData = await res.json()
          const errMsg = errData.stock_errors
            ? errData.stock_errors.map(e => `${e.item}: ${e.error}`).join('\n')
            : (errData.error || 'Một số sản phẩm không đủ hàng!')
          alert(`Lỗi stock: ${errMsg}`)
          // Reload cart to reflect current stock
          const cartRes = await fetch(`${API_URL}/cart`, { headers: getAuthHeaders() })
          if (cartRes.ok) {
            const cartData = await cartRes.json()
            setCartItems(cartData.cart?.items || [])
          }
          setProcessing(false)
          return
        }

        if (res.ok) {
          const data = await res.json()
          setOrderId(data.order._id)
        } else {
          const errData = await res.json()
          alert(errData.error || 'Có lỗi xảy ra khi đặt hàng')
          setProcessing(false)
          return
        }
      } else {
        setOrderId('ORD' + Date.now().toString().slice(-8))
      }

      // Clear cart via API
      if (token) {
        try {
          await fetch(`${API_URL}/cart/clear`, {
            method: 'DELETE',
            headers: getAuthHeaders(),
          })
        } catch {
          // ignore
        }
      }

      setProcessing(false)
      setOrderSuccess(true)
    } catch (error) {
      console.error('Error placing order:', error)
      alert('Có lỗi xảy ra khi đặt hàng')
      setProcessing(false)
    }
  }

  if (loading) {
    return (
      <div className="checkout-page">
        <div className="checkout-loading">
          <div className="checkout-spinner"></div>
        </div>
      </div>
    )
  }

  if (orderSuccess) {
    return (
      <div className="checkout-page">
        <div className="checkout-container">
          <div className="checkout-success">
            <div className="checkout-success__icon">
              <FaCheck />
            </div>
            <h2>Đặt hàng thành công!</h2>
            <p className="checkout-success__order-id">Mã đơn hàng: <strong>{orderId}</strong></p>
            <p>Cảm ơn bạn đã đặt hàng. Chúng tôi sẽ liên hệ xác nhận sớm nhất.</p>
            <div className="checkout-success__actions">
              <Link to="/orders" className="checkout-btn checkout-btn__primary">
                Xem đơn hàng
              </Link>
              <Link to="/products" className="checkout-btn checkout-btn__outline">
                Tiếp tục mua sắm
              </Link>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (cartItems.length === 0) {
    return (
      <div className="checkout-page">
        <div className="checkout-container">
          <div className="checkout-empty">
            <FaBox size={64} />
            <h2>Giỏ hàng trống</h2>
            <p>Hãy thêm sản phẩm vào giỏ hàng để đặt mua</p>
            <Link to="/products" className="checkout-btn checkout-btn__primary">
              Mua sắm ngay
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="checkout-page">
      <div className="checkout-container">
        <h1 className="checkout-title">Thanh toán</h1>

        <div className="checkout-progress">
          <div className={`checkout-progress__step ${step >= 1 ? 'active' : ''} ${step > 1 ? 'done' : ''}`}>
            <div className="checkout-progress__num">{step > 1 ? <FaCheck size={14} /> : '1'}</div>
            <span>Địa chỉ giao hàng</span>
          </div>
          <div className="checkout-progress__line"></div>
          <div className={`checkout-progress__step ${step >= 2 ? 'active' : ''} ${step > 2 ? 'done' : ''}`}>
            <div className="checkout-progress__num">{step > 2 ? <FaCheck size={14} /> : '2'}</div>
            <span>Phương thức thanh toán</span>
          </div>
          <div className="checkout-progress__line"></div>
          <div className={`checkout-progress__step ${step >= 3 ? 'active' : ''}`}>
            <div className="checkout-progress__num">3</div>
            <span>Xác nhận đơn hàng</span>
          </div>
        </div>

        <div className="checkout-layout">
          <div className="checkout-left">
            {step === 1 && (
              <div className="checkout-section">
                <div className="checkout-section__header">
                  <FaMapMarkerAlt />
                  <h2>Địa chỉ giao hàng</h2>
                </div>

                {savedAddresses.length > 0 && (
                  <div className="checkout-form__group">
                    <label>Chọn địa chỉ đã lưu</label>
                    <div className="checkout-address-picker">
                      <select
                        value={selectedAddressId}
                        onChange={(e) => handleSelectAddress(e.target.value)}
                        className="checkout-address-select"
                      >
                        <option value="">— Nhập địa chỉ mới —</option>
                        {savedAddresses.map(addr => (
                          <option key={addr.id || addr._id} value={addr.id || addr._id}>
                            {addr.name} — {addr.phone} — {addr.address}{addr.district ? `, ${addr.district}` : ''}{addr.city ? `, ${addr.city}` : ''}
                            {addr.is_default ? ' (Mặc định)' : ''}
                          </option>
                        ))}
                      </select>
                      <Link to="/profile?tab=address" className="checkout-address-manage-link">
                        Quản lý địa chỉ
                      </Link>
                    </div>
                  </div>
                )}

                <div className="checkout-form">
                  <div className="checkout-form__row">
                    <div className="checkout-form__group">
                      <label>Họ và tên người nhận</label>
                      <input type="text" name="name" value={shippingInfo.name} onChange={handleInputChange} placeholder="VD: Nguyễn Văn A" />
                    </div>
                    <div className="checkout-form__group">
                      <label>Số điện thoại</label>
                      <input type="tel" name="phone" value={shippingInfo.phone} onChange={handleInputChange} placeholder="VD: 0912345678" />
                    </div>
                  </div>
                  <div className="checkout-form__group">
                    <label>Địa chỉ</label>
                    <input type="text" name="address" value={shippingInfo.address} onChange={handleInputChange} placeholder="VD: 123 Đường ABC, Phường XYZ" />
                  </div>
                  <div className="checkout-form__row">
                    <div className="checkout-form__group">
                      <label>Tỉnh/Thành phố</label>
                      <input type="text" name="city" value={shippingInfo.city} onChange={handleInputChange} placeholder="VD: TP.HCM" />
                    </div>
                    <div className="checkout-form__group">
                      <label>Quận/Huyện</label>
                      <input type="text" name="district" value={shippingInfo.district} onChange={handleInputChange} placeholder="VD: Quận 1" />
                    </div>
                  </div>
                  <div className="checkout-form__group">
                    <label>Ghi chú (tùy chọn)</label>
                    <textarea name="note" value={shippingInfo.note} onChange={handleInputChange} placeholder="VD: Giao giờ hành chính" rows="2" />
                  </div>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="checkout-section">
                <div className="checkout-section__header">
                  <FaCreditCard />
                  <h2>Phương thức thanh toán</h2>
                </div>
                <div className="checkout-payment">
                  <label className={`checkout-payment__option ${paymentMethod === 'cod' ? 'active' : ''}`}>
                    <input type="radio" name="payment" value="cod" checked={paymentMethod === 'cod'} onChange={() => setPaymentMethod('cod')} />
                    <div className="checkout-payment__icon"><FaMoneyBill /></div>
                    <div className="checkout-payment__info">
                      <span className="checkout-payment__name">Thanh toán khi nhận hàng (COD)</span>
                      <span className="checkout-payment__desc">An toàn, tiện lợi, không cần thẻ</span>
                    </div>
                    {paymentMethod === 'cod' && <FaCheck className="checkout-payment__check" />}
                  </label>

                  <label className={`checkout-payment__option ${paymentMethod === 'bank' ? 'active' : ''}`}>
                    <input type="radio" name="payment" value="bank" checked={paymentMethod === 'bank'} onChange={() => setPaymentMethod('bank')} />
                    <div className="checkout-payment__icon"><FaCreditCard /></div>
                    <div className="checkout-payment__info">
                      <span className="checkout-payment__name">Chuyển khoản ngân hàng</span>
                      <span className="checkout-payment__desc">STK: 123456789 - Vietcombank</span>
                    </div>
                    {paymentMethod === 'bank' && <FaCheck className="checkout-payment__check" />}
                  </label>

                  <label className={`checkout-payment__option ${paymentMethod === 'vnpay' ? 'active' : ''}`}>
                    <input type="radio" name="payment" value="vnpay" checked={paymentMethod === 'vnpay'} onChange={() => setPaymentMethod('vnpay')} />
                    <div className="checkout-payment__icon"><FaWallet /></div>
                    <div className="checkout-payment__info">
                      <span className="checkout-payment__name">VNPay</span>
                      <span className="checkout-payment__desc">Thanh toán qua QR code VNPay</span>
                    </div>
                    {paymentMethod === 'vnpay' && <FaCheck className="checkout-payment__check" />}
                  </label>

                  <label className={`checkout-payment__option ${paymentMethod === 'momo' ? 'active' : ''}`}>
                    <input type="radio" name="payment" value="momo" checked={paymentMethod === 'momo'} onChange={() => setPaymentMethod('momo')} />
                    <div className="checkout-payment__icon"><FaWallet /></div>
                    <div className="checkout-payment__info">
                      <span className="checkout-payment__name">MoMo</span>
                      <span className="checkout-payment__desc">Thanh toán qua ví MoMo</span>
                    </div>
                    {paymentMethod === 'momo' && <FaCheck className="checkout-payment__check" />}
                  </label>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="checkout-section">
                <div className="checkout-section__header">
                  <FaBox />
                  <h2>Xác nhận đơn hàng</h2>
                </div>
                <div className="checkout-confirm__box">
                  <h3>Thông tin giao hàng</h3>
                  <div className="checkout-confirm__row">
                    <span className="checkout-confirm__label">Người nhận</span>
                    <span>{shippingInfo.name} - {shippingInfo.phone}</span>
                  </div>
                  <div className="checkout-confirm__row">
                    <span className="checkout-confirm__label">Địa chỉ</span>
                    <span>{shippingInfo.address}{shippingInfo.district ? `, ${shippingInfo.district}` : ''}{shippingInfo.city ? `, ${shippingInfo.city}` : ''}</span>
                  </div>
                  <div className="checkout-confirm__row highlight">
                    <FaTruck />
                    <span>Dự kiến giao hàng:</span>
                    <strong>{getExpectedDelivery()}</strong>
                  </div>
                </div>
                <div className="checkout-confirm__box">
                  <h3>Phương thức thanh toán</h3>
                  <div className="checkout-confirm__payment">
                    {paymentMethod === 'cod' && <><FaMoneyBill /> Thanh toán khi nhận hàng (COD)</>}
                    {paymentMethod === 'bank' && <><FaCreditCard /> Chuyển khoản ngân hàng</>}
                    {paymentMethod === 'vnpay' && <><FaWallet /> Thanh toán qua VNPay</>}
                    {paymentMethod === 'momo' && <><FaWallet /> Thanh toán qua MoMo</>}
                  </div>
                </div>
              </div>
            )}

            <div className="checkout-nav">
              {step > 1 && (
                <button className="checkout-btn checkout-btn__outline" onClick={handlePrevStep}>
                  <FaChevronLeft /> Quay lại
                </button>
              )}
              {step < 3 && (
                <button className="checkout-btn checkout-btn__primary" onClick={handleNextStep} disabled={step === 1 && !canProceedStep1}>
                  Tiếp tục <FaChevronRight />
                </button>
              )}
              {step === 3 && (
                <button className="checkout-btn checkout-btn__primary checkout-btn__buy" onClick={handlePlaceOrder} disabled={processing}>
                  {processing ? <><div className="checkout-spinner-sm"></div> Đang xử lý...</> : <><FaLock /> Đặt hàng ngay</>}
                </button>
              )}
            </div>
          </div>

          <div className="checkout-right">
            <div className="checkout-summary">
              <div className="checkout-summary__header">
                <h3>Đơn hàng ({cartItems.length} sản phẩm)</h3>
              </div>
              <div className="checkout-summary__items">
                  {cartItems.map(item => (
                  <div key={item.product_id || item._id || item.id} className="checkout-summary__item">
                    <div className="checkout-summary__item-img">
                      <img src={item.image || 'https://via.placeholder.com/60'} alt={item.name} />
                      <span className="checkout-summary__item-qty">{item.quantity}</span>
                    </div>
                    <div className="checkout-summary__item-info">
                      <h4>{item.name}</h4>
                    </div>
                    <div className="checkout-summary__item-price">{formatPrice(item.price * item.quantity)}</div>
                  </div>
                ))}
              </div>

              {/* Voucher Input */}
              <div className="checkout-voucher">
                {appliedCoupon ? (
                  <div className="checkout-voucher__applied">
                    <div className="checkout-voucher__applied-info">
                      <FaCheckCircle style={{ color: '#10B981' }} />
                      <div>
                        <strong>{appliedCoupon.code}</strong>
                        <div className="checkout-voucher__applied-desc">
                          {appliedCoupon.discount_type === 'percent'
                            ? `Giảm ${appliedCoupon.discount_value}%`
                            : `Giảm ${formatPrice(appliedCoupon.discount_value)}`}
                          {appliedCoupon.max_discount && ` (tối đa ${formatPrice(appliedCoupon.max_discount)})`}
                        </div>
                      </div>
                    </div>
                    <button
                      className="checkout-voucher__remove"
                      onClick={handleRemoveCoupon}
                      type="button"
                      title="Bỏ voucher"
                    >
                      <FaTimes />
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="checkout-voucher__input-group">
                      <FaTag className="checkout-voucher__icon" />
                      <input
                        type="text"
                        placeholder="Nhập mã voucher"
                        value={couponInput}
                        onChange={(e) => {
                          setCouponInput(e.target.value.toUpperCase())
                          setCouponError('')
                        }}
                        onKeyDown={(e) => e.key === 'Enter' && handleApplyCoupon()}
                        disabled={couponLoading}
                        className="checkout-voucher__input"
                      />
                      <button
                        className="checkout-voucher__btn"
                        onClick={handleApplyCoupon}
                        disabled={couponLoading || !couponInput.trim()}
                        type="button"
                      >
                        {couponLoading ? 'Đang kiểm tra...' : 'Áp dụng'}
                      </button>
                    </div>
                    {couponError && (
                      <div className="checkout-voucher__error">
                        <FaExclamationCircle /> {couponError}
                      </div>
                    )}
                  </>
                )}
              </div>

              <div className="checkout-summary__totals">
                <div className="checkout-summary__row">
                  <span>Tạm tính</span>
                  <span>{formatPrice(subtotal)}</span>
                </div>
                <div className="checkout-summary__row">
                  <span>Phí vận chuyển</span>
                  <span className={shipping === 0 ? 'free' : ''}>{shipping === 0 ? 'Miễn phí' : formatPrice(shipping)}</span>
                </div>
                {discount > 0 && (
                  <div className="checkout-summary__row discount">
                    <span>
                      Giảm giá
                      {appliedCoupon && <small style={{ marginLeft: 6, color: '#999' }}>({appliedCoupon.code})</small>}
                    </span>
                    <span>-{formatPrice(discount)}</span>
                  </div>
                )}
                <div className="checkout-summary__total">
                  <span>Tổng cộng</span>
                  <span className="checkout-summary__total-price">{formatPrice(total)}</span>
                </div>
              </div>
              <div className="checkout-summary__benefits">
                <div className="checkout-summary__benefit"><FaShieldAlt /> Hàng chính hãng 100%</div>
                <div className="checkout-summary__benefit"><FaTruck /> Giao hàng nhanh 3-7 ngày</div>
                <div className="checkout-summary__benefit"><FaBox /> Đổi trả trong 7 ngày</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Checkout
