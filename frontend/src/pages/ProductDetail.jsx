import React, { useState, useEffect, useCallback } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import {
  FaHeart, FaCartPlus, FaStar, FaMinus, FaPlus, FaCheck, FaTruck,
  FaShieldAlt, FaUndo, FaArrowRight, FaChevronRight, FaUser, FaThumbsUp
} from 'react-icons/fa'
import './ProductDetail.css'

import API_URL from '../config'

const formatPrice = (price) => {
  if (price == null) return '0 đ'
  return new Intl.NumberFormat('vi-VN').format(price) + ' đ'
}

const StarRating = ({ rating, size = 14, interactive = false, onRate }) => {
  const [hover, setHover] = useState(0)
  return (
    <div style={{ display: 'flex', gap: 2 }}>
      {[1, 2, 3, 4, 5].map(star => (
        <FaStar
          key={star}
          size={size}
          style={{
            cursor: interactive ? 'pointer' : 'default',
            color: (interactive ? (hover || rating) >= star : rating >= star)
              ? '#F59E0B' : '#333'
          }}
          onMouseEnter={() => interactive && setHover(star)}
          onMouseLeave={() => interactive && setHover(0)}
          onClick={() => interactive && onRate && onRate(star)}
        />
      ))}
    </div>
  )
}

const ProductDetail = () => {
  const { id } = useParams()
  const navigate = useNavigate()

  const [product, setProduct] = useState(null)
  const [relatedProducts, setRelatedProducts] = useState([])
  const [quantity, setQuantity] = useState(1)
  const [selectedImage, setSelectedImage] = useState(0)
  const [addedToCart, setAddedToCart] = useState(false)
  const [loading, setLoading] = useState(true)
  const [wishlist, setWishlist] = useState(false)
  const [error, setError] = useState(null)

  // Reviews state
  const [activeTab, setActiveTab] = useState('description')
  const [reviews, setReviews] = useState([])
  const [reviewsTotal, setReviewsTotal] = useState(0)
  const [reviewsPage, setReviewsPage] = useState(1)
  const [reviewsPages, setReviewsPages] = useState(0)
  const [ratingStats, setRatingStats] = useState({})
  const [loadingReviews, setLoadingReviews] = useState(false)

  // Review form state
  const [reviewRating, setReviewRating] = useState(0)
  const [reviewComment, setReviewComment] = useState('')
  const [submittingReview, setSubmittingReview] = useState(false)
  const [reviewMsg, setReviewMsg] = useState(null)

  const getAuthHeaders = useCallback(() => {
    const token = localStorage.getItem('token')
    return {
      'Content-Type': 'application/json',
      ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
    }
  }, [])

  const fetchProduct = useCallback(async () => {
    if (!id) {
      setError('ID sản phẩm không hợp lệ')
      setLoading(false)
      return
    }

    setLoading(true)
    setError(null)

    try {
      const [productRes, productsRes] = await Promise.all([
        fetch(`${API_URL}/products/${id}`),
        fetch(`${API_URL}/products?limit=200`),
      ])

      if (!productRes.ok) {
        setError('Không tìm thấy sản phẩm này')
        setLoading(false)
        return
      }

      const productData = await productRes.json()

      if (!productData || !productData.product) {
        setError('Sản phẩm không tồn tại hoặc đã bị xóa')
        setLoading(false)
        return
      }

      setProduct(productData.product)

      if (productsRes.ok) {
        const productsData = await productsRes.json()
        const productCategorySlug = productData.product.category_slug || ''
        const related = (productsData.products || [])
          .filter(p =>
            (p.category_slug || p.category) === productCategorySlug &&
            p._id !== id
          )
          .slice(0, 6)
        setRelatedProducts(related)
      }
    } catch (err) {
      console.error('fetchProduct error:', err)
      setError('Không thể tải sản phẩm. Vui lòng thử lại.')
    }

    setLoading(false)
  }, [id])

  const fetchReviews = useCallback(async (page = 1) => {
    if (!id) return
    setLoadingReviews(true)
    try {
      const res = await fetch(`${API_URL}/reviews?product_id=${id}&page=${page}&limit=10`)
      if (res.ok) {
        const data = await res.json()
        setReviews(data.reviews || [])
        setReviewsTotal(data.total || 0)
        setReviewsPages(data.pages || 0)
        setReviewsPage(data.page || 1)
        setRatingStats(data.rating_stats || {})
      }
    } catch (err) {
      console.error('fetchReviews error:', err)
    }
    setLoadingReviews(false)
  }, [id])

  useEffect(() => {
    setQuantity(1)
    setSelectedImage(0)
    setActiveTab('description')
    fetchProduct()
    window.scrollTo(0, 0)
  }, [id, fetchProduct])

  useEffect(() => {
    if (!loading && product && activeTab === 'reviews') {
      fetchReviews(1)
    }
  }, [activeTab, loading, product, fetchReviews])

  const handleAddToCart = async () => {
    if (!product) return
    const token = localStorage.getItem('token')
    if (!token) {
      alert('Vui lòng đăng nhập để thêm sản phẩm vào giỏ hàng')
      navigate('/login')
      return
    }
    try {
      const res = await fetch(`${API_URL}/cart/add`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ product_id: product._id, quantity }),
      })
      const data = await res.json()
      if (!res.ok) {
        alert(data.error || 'Có lỗi xảy ra')
        return
      }
      setAddedToCart(true)
      setTimeout(() => setAddedToCart(false), 2000)
      window.dispatchEvent(new Event('cartUpdated'))
    } catch (err) {
      console.error('Add to cart error:', err)
      alert('Có lỗi xảy ra khi thêm vào giỏ hàng')
    }
  }

  const handleBuyNow = async () => {
    if (!product) return
    const token = localStorage.getItem('token')
    if (!token) {
      navigate('/login')
      return
    }
    try {
      const res = await fetch(`${API_URL}/cart/add`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ product_id: product._id, quantity }),
      })
      const data = await res.json()
      if (!res.ok) {
        alert(data.error || 'Có lỗi xảy ra')
        return
      }
      navigate('/cart')
    } catch (err) {
      console.error('Buy now error:', err)
    }
  }

  const handleSubmitReview = async (e) => {
    e.preventDefault()
    const token = localStorage.getItem('token')
    if (!token) {
      alert('Vui lòng đăng nhập để gửi đánh giá')
      navigate('/login')
      return
    }
    if (reviewRating === 0) {
      setReviewMsg({ type: 'error', text: 'Vui lòng chọn số sao đánh giá' })
      return
    }

    setSubmittingReview(true)
    setReviewMsg(null)
    try {
      const res = await fetch(`${API_URL}/reviews`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          product_id: id,
          rating: reviewRating,
          comment: reviewComment
        })
      })
      const data = await res.json()
      if (res.ok) {
        setReviewMsg({ type: 'success', text: 'Gửi đánh giá thành công! Cảm ơn bạn.' })
        setReviewRating(0)
        setReviewComment('')
        fetchReviews(1)
        // Reload product to get updated avg_rating
        fetchProduct()
      } else {
        setReviewMsg({ type: 'error', text: data.error || 'Có lỗi xảy ra' })
      }
    } catch {
      setReviewMsg({ type: 'error', text: 'Không thể gửi đánh giá' })
    }
    setSubmittingReview(false)
    setTimeout(() => setReviewMsg(null), 4000)
  }

  if (loading) {
    return (
      <div className="detail-page">
        <div className="detail-loading">
          <div className="detail-spinner" />
        </div>
      </div>
    )
  }

  if (error || !product) {
    return (
      <div className="detail-page">
        <div className="detail-container">
          <div className="detail-empty">
            <h2>{error || 'Không tìm thấy sản phẩm'}</h2>
            <Link to="/products" className="detail-back-link">← Quay lại cửa hàng</Link>
          </div>
        </div>
      </div>
    )
  }

  const stock = product.stock || 0
  const isOutOfStock = stock <= 0
  const isLowStock = stock > 0 && stock <= 10
  const maxQty = Math.min(stock, 99)
  const images = (product.images && product.images.length > 0)
    ? product.images
    : ['https://via.placeholder.com/500x500/f5f5f5/999?text=No+Image']
  const categorySlug = product.category_slug || ''
  const categoryName = product.category || product.category_name || 'Sản phẩm'
  const productName = product.name || 'Sản phẩm'
  const productDescription = product.description || ''
  const avgRating = product.avg_rating || product.rating || 0
  const reviewCount = product.review_count || 0
  const sold = product.sold || 0
  const originalPrice = product.original_price || 0
  const currentPrice = product.price || 0
  const discount = originalPrice > currentPrice && originalPrice > 0
    ? Math.round((originalPrice - currentPrice) / originalPrice * 100)
    : 0

  const totalReviews = Object.values(ratingStats).reduce((a, b) => a + b, 0) || reviewsTotal

  return (
    <div className="detail-page">
      <div className="detail-container">

        {/* Breadcrumb */}
        <nav className="detail-breadcrumb">
          <Link to="/">Trang chủ</Link>
          <FaChevronRight size={12} />
          <Link to="/products">Sản phẩm</Link>
          <FaChevronRight size={12} />
          <Link to={`/products?category=${categorySlug}`}>{categoryName}</Link>
          <FaChevronRight size={12} />
          <span>{productName}</span>
        </nav>

        {/* Main Content */}
        <div className="detail-main">

          {/* Left - Images */}
          <div className="detail-images">
            <div className="detail-images__main">
              <img
                src={images[selectedImage] || images[0]}
                alt={productName}
                onError={(e) => { e.target.src = 'https://via.placeholder.com/500x500/f5f5f5/999?text=No+Image' }}
              />
              {discount > 0 && (
                <div className="detail-images__badge">-{discount}%</div>
              )}
            </div>
            <div className="detail-images__thumbs">
              {images.map((img, index) => (
                <button
                  key={index}
                  className={`detail-images__thumb ${selectedImage === index ? 'active' : ''}`}
                  onClick={() => setSelectedImage(index)}
                >
                  <img
                    src={img}
                    alt={`${productName} ${index + 1}`}
                    onError={(e) => { e.target.src = 'https://via.placeholder.com/100x100/f5f5f5/999?text=No' }}
                  />
                </button>
              ))}
            </div>
          </div>

          {/* Right - Info */}
          <div className="detail-info">
            <div className="detail-info__header">
              <span className="detail-info__category">{categoryName}</span>
              <h1 className="detail-info__title">{productName}</h1>

              <div className="detail-info__meta">
                <div className="detail-info__rating">
                  <StarRating rating={avgRating} size={14} />
                  <span style={{ marginLeft: 4 }}>{avgRating > 0 ? avgRating.toFixed(1) : 'Chưa có'}/5</span>
                  {reviewCount > 0 && (
                    <span style={{ color: '#888', marginLeft: 8, fontSize: 13 }}>
                      ({reviewCount.toLocaleString()} đánh giá)
                    </span>
                  )}
                </div>
                <span className="detail-info__sold">
                  {typeof sold === 'number' ? sold.toLocaleString() : sold} đã bán
                </span>
              </div>
            </div>

            <div className="detail-info__price">
              <span className="detail-info__price-current">{formatPrice(currentPrice)}</span>
              {originalPrice > currentPrice && (
                <>
                  <span className="detail-info__price-old">{formatPrice(originalPrice)}</span>
                  <span className="detail-info__price-discount">-{discount}%</span>
                </>
              )}
            </div>

            <div className="detail-info__qty">
              <label>Số lượng</label>
              <div className="detail-info__qty-control">
                <button onClick={() => setQuantity(q => Math.max(1, q - 1))} disabled={quantity <= 1 || isOutOfStock}>
                  <FaMinus size={12} />
                </button>
                <input
                  type="number"
                  value={quantity}
                  onChange={(e) => {
                    const val = parseInt(e.target.value) || 1
                    setQuantity(Math.max(1, Math.min(maxQty, val)))
                  }}
                  min={1}
                  max={maxQty}
                  disabled={isOutOfStock}
                />
                <button onClick={() => setQuantity(q => Math.min(maxQty, q + 1))} disabled={quantity >= maxQty || isOutOfStock}>
                  <FaPlus size={12} />
                </button>
              </div>
              {isOutOfStock ? (
                <span className="detail-info__qty-stock out-of-stock">Hết hàng</span>
              ) : isLowStock ? (
                <span className="detail-info__qty-stock low-stock">Chỉ còn lại: {stock}</span>
              ) : (
                <span className="detail-info__qty-stock">Còn lại: {stock}</span>
              )}
            </div>

            <div className="detail-info__actions">
              <button
                className={`detail-btn detail-btn__cart ${addedToCart ? 'added' : ''} ${isOutOfStock ? 'disabled' : ''}`}
                onClick={handleAddToCart}
                disabled={isOutOfStock}
              >
                {isOutOfStock ? (
                  'Hết hàng'
                ) : addedToCart ? (
                  <><FaCheck /> Đã thêm vào giỏ</>
                ) : (
                  <><FaCartPlus /> Thêm vào giỏ</>
                )}
              </button>
              <button
                className={`detail-btn detail-btn__wish ${wishlist ? 'active' : ''}`}
                onClick={() => setWishlist(w => !w)}
              >
                <FaHeart />
              </button>
              <button
                className={`detail-btn detail-btn__buy ${isOutOfStock ? 'disabled' : ''}`}
                onClick={handleBuyNow}
                disabled={isOutOfStock}
              >
                {isOutOfStock ? (
                  'Hết hàng'
                ) : (
                  <>Mua ngay <FaArrowRight size={14} /></>
                )}
              </button>
            </div>

            <div className="detail-info__benefits">
              <div className="detail-benefit">
                <FaTruck />
                <span>Miễn phí vận chuyển cho đơn từ 500K</span>
              </div>
              <div className="detail-benefit">
                <FaShieldAlt />
                <span>Cam kết chính hãng 100%</span>
              </div>
              <div className="detail-benefit">
                <FaUndo />
                <span>Đổi trả trong 30 ngày</span>
              </div>
            </div>
          </div>
        </div>

        {/* Tabbed Section: Description + Reviews */}
        <div className="detail-tabs">
          <div className="detail-tabs__header">
            <button
              className={`detail-tabs__btn ${activeTab === 'description' ? 'active' : ''}`}
              onClick={() => setActiveTab('description')}
            >
              Mô tả sản phẩm
            </button>
            <button
              className={`detail-tabs__btn ${activeTab === 'reviews' ? 'active' : ''}`}
              onClick={() => setActiveTab('reviews')}
            >
              Đánh giá ({reviewCount > 0 ? reviewCount : reviewsTotal})
            </button>
          </div>

          <div className="detail-tabs__content">
            {/* ====== MÔ TẢ TAB ====== */}
            {activeTab === 'description' && (
              <div className="detail-description">
                <p>{productDescription || productName}</p>
              </div>
            )}

            {/* ====== ĐÁNH GIÁ TAB ====== */}
            {activeTab === 'reviews' && (
              <div className="detail-reviews">
                <div className="detail-reviews__layout">
                  {/* Left: Rating Summary */}
                  <div className="detail-reviews__summary">
                    <div className="detail-reviews__avg">
                      <div style={{ fontSize: 48, fontWeight: 900, color: '#FF3B30', lineHeight: 1 }}>
                        {avgRating > 0 ? avgRating.toFixed(1) : '0.0'}
                      </div>
                      <StarRating rating={avgRating} size={16} />
                      <div style={{ color: '#888', fontSize: 13, marginTop: 4 }}>
                        {reviewCount > 0 ? `${reviewCount} đánh giá` : 'Chưa có đánh giá'}
                      </div>
                    </div>

                    {/* Rating breakdown bars */}
                    <div className="detail-reviews__breakdown">
                      {[5, 4, 3, 2, 1].map(star => {
                        const count = ratingStats[star] || 0
                        const pct = totalReviews > 0 ? (count / totalReviews * 100) : 0
                        return (
                          <div key={star} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                            <span style={{ fontSize: 12, color: '#888', width: 40 }}>{star} ★</span>
                            <div style={{ flex: 1, height: 6, background: '#333', borderRadius: 3, overflow: 'hidden' }}>
                              <div style={{
                                height: '100%',
                                width: `${pct}%`,
                                background: '#F59E0B',
                                borderRadius: 3,
                                transition: 'width 0.3s'
                              }} />
                            </div>
                            <span style={{ fontSize: 12, color: '#888', width: 30, textAlign: 'right' }}>{count}</span>
                          </div>
                        )
                      })}
                    </div>
                  </div>

                  {/* Right: Reviews List + Form */}
                  <div className="detail-reviews__right">
                    {/* Submit Review Form */}
                    <div className="detail-reviews__form">
                      <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 12 }}>Gửi đánh giá của bạn</h3>
                      <form onSubmit={handleSubmitReview}>
                        <div style={{ marginBottom: 12 }}>
                          <label style={{ display: 'block', fontSize: 12, color: '#888', marginBottom: 6 }}>Đánh giá của bạn *</label>
                          <StarRating rating={reviewRating} size={22} interactive onRate={setReviewRating} />
                        </div>
                        <div style={{ marginBottom: 12 }}>
                          <label style={{ display: 'block', fontSize: 12, color: '#888', marginBottom: 6 }}>Bình luận</label>
                          <textarea
                            value={reviewComment}
                            onChange={e => setReviewComment(e.target.value)}
                            placeholder="Chia sẻ trải nghiệm của bạn về sản phẩm này..."
                            style={{
                              width: '100%', minHeight: 80, padding: 10,
                              background: '#252525', border: '1px solid #333',
                              borderRadius: 8, color: '#fff', fontSize: 13,
                              resize: 'vertical', fontFamily: 'inherit'
                            }}
                          />
                        </div>
                        {reviewMsg && (
                          <div style={{
                            padding: '8px 12px', borderRadius: 6, fontSize: 13,
                            marginBottom: 10,
                            background: reviewMsg.type === 'success' ? 'rgba(16,185,129,0.1)' : 'rgba(239,68,68,0.1)',
                            color: reviewMsg.type === 'success' ? '#10B981' : '#EF4444',
                            border: `1px solid ${reviewMsg.type === 'success' ? '#10B981' : '#EF4444'}`
                          }}>
                            {reviewMsg.text}
                          </div>
                        )}
                        <button
                          type="submit"
                          disabled={submittingReview}
                          style={{
                            padding: '8px 20px', background: '#FF3B30', color: '#fff',
                            border: 'none', borderRadius: 8, fontSize: 13, fontWeight: 700,
                            cursor: submittingReview ? 'not-allowed' : 'pointer',
                            opacity: submittingReview ? 0.6 : 1
                          }}
                        >
                          {submittingReview ? 'Đang gửi...' : 'Gửi đánh giá'}
                        </button>
                      </form>
                    </div>

                    {/* Reviews List */}
                    <div className="detail-reviews__list">
                      <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 16 }}>
                        {reviewsTotal > 0 ? `${reviewsTotal} đánh giá` : 'Chưa có đánh giá nào'}
                      </h3>

                      {loadingReviews ? (
                        <div style={{ textAlign: 'center', padding: 40, color: '#666' }}>Đang tải đánh giá...</div>
                      ) : reviews.length === 0 ? (
                        <div style={{ textAlign: 'center', padding: 40, color: '#666' }}>
                          <p style={{ marginBottom: 8 }}>Chưa có đánh giá nào cho sản phẩm này.</p>
                          <p style={{ fontSize: 12 }}>Hãy là người đầu tiên đánh giá!</p>
                        </div>
                      ) : (
                        <>
                          {reviews.map(r => (
                            <div key={r._id} style={{
                              padding: '16px 0',
                              borderBottom: '1px solid #333'
                            }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                  <div style={{
                                    width: 32, height: 32, borderRadius: '50%',
                                    background: '#333', display: 'flex',
                                    alignItems: 'center', justifyContent: 'center'
                                  }}>
                                    <FaUser size={14} color="#888" />
                                  </div>
                                  <div>
                                    <span style={{ fontWeight: 600, fontSize: 13 }}>
                                      {r.user_name || 'Khách hàng'}
                                    </span>
                                    {r.is_verified && (
                                      <span style={{
                                        marginLeft: 6, fontSize: 10, background: '#10B98120',
                                        color: '#10B981', padding: '1px 6px', borderRadius: 4, fontWeight: 600
                                      }}>
                                        ✓ Đã mua hàng
                                      </span>
                                    )}
                                  </div>
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                  <StarRating rating={r.rating} size={12} />
                                  <span style={{ fontSize: 11, color: '#666' }}>
                                    {r.created_at ? new Date(r.created_at).toLocaleDateString('vi-VN') : ''}
                                  </span>
                                </div>
                              </div>
                              {r.comment && (
                                <p style={{ color: '#ccc', fontSize: 13, lineHeight: 1.6, margin: 0 }}>
                                  {r.comment}
                                </p>
                              )}
                            </div>
                          ))}

                          {/* Pagination */}
                          {reviewsPages > 1 && (
                            <div style={{ display: 'flex', justifyContent: 'center', gap: 8, paddingTop: 16 }}>
                              {Array.from({ length: Math.min(reviewsPages, 5) }, (_, i) => {
                                const page = i + 1
                                return (
                                  <button
                                    key={page}
                                    onClick={() => fetchReviews(page)}
                                    style={{
                                      width: 32, height: 32, borderRadius: 6, border: 'none',
                                      background: page === reviewsPage ? '#FF3B30' : '#333',
                                      color: '#fff', fontSize: 13, cursor: 'pointer'
                                    }}
                                  >
                                    {page}
                                  </button>
                                )
                              })}
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Related Products */}
        {relatedProducts.length > 0 && (
          <div className="detail-related">
            <h2>Sản phẩm liên quan</h2>
            <div className="detail-related__grid">
              {relatedProducts.map(p => (
                <div
                  key={p._id}
                  className="detail-related__item"
                  onClick={() => navigate(`/product/${p._id}`)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => e.key === 'Enter' && navigate(`/product/${p._id}`)}
                >
                  <div className="detail-related__img">
                    <img
                      src={(p.images && p.images[0]) || 'https://via.placeholder.com/200'}
                      alt={p.name}
                      onError={(e) => { e.target.src = 'https://via.placeholder.com/200/f5f5f5/999?text=No' }}
                    />
                    {p.original_price > p.price && (
                      <span className="detail-related__badge">
                        -{Math.round((p.original_price - p.price) / p.original_price * 100)}%
                      </span>
                    )}
                  </div>
                  <h3>{p.name}</h3>
                  <span className="detail-related__price">{formatPrice(p.price)}</span>
                  <span className="detail-related__sold">
                    {typeof p.sold === 'number' ? p.sold.toLocaleString() : (p.sold || 0)} đã bán
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default ProductDetail
