import { memo, useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { FaHeart, FaShoppingCart } from 'react-icons/fa'
import { formatPrice, calculateDiscount } from '../mockData'
import API_URL from '../config'

const ProductCard = memo(({ product }) => {
  const [isWishlisted, setIsWishlisted] = useState(false)
  const navigate = useNavigate()

  const productId = product._id || product.id
  const productImage = product.images?.[0] || product.image || 'https://via.placeholder.com/300'
  const originalPrice = product.original_price || product.originalPrice
  const currentPrice = product.price
  const productName = product.name
  const categoryName = product.category_name || product.category || ''
  const rating = product.rating || 0
  const sold = product.sold || 0

  const discountPercentage = originalPrice ? calculateDiscount(originalPrice, currentPrice) : 0

  const handleAddToCart = useCallback(async (e) => {
    e.stopPropagation()
    e.preventDefault()
    const token = localStorage.getItem('token')
    if (!token) {
      navigate('/login')
      return
    }
    try {
      await fetch(`${API_URL}/cart/add`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ product_id: productId, quantity: 1 }),
      })
      window.dispatchEvent(new Event('cartUpdated'))
    } catch (err) {
      console.error('Add to cart error:', err)
    }
  }, [productId, navigate])

  const handleWishlist = useCallback((e) => {
    e.stopPropagation()
    e.preventDefault()
    setIsWishlisted(prev => !prev)
  }, [])

  const handleCardClick = useCallback(() => {
    navigate(`/product/${productId}`)
  }, [productId, navigate])

  return (
    <div className="product-card" onClick={handleCardClick}>
      <div className="product-card-image">
        <img src={productImage} alt={productName} loading="lazy" decoding="async" />

        {discountPercentage > 0 && (
          <span className="product-card-badge">-{discountPercentage}%</span>
        )}

        <button
          className={`product-card-favorite ${isWishlisted ? 'active' : ''}`}
          onClick={handleWishlist}
          aria-label="Yêu thích"
        >
          <FaHeart />
        </button>

        <button className="product-card-add-btn" onClick={handleAddToCart}>
          <FaShoppingCart />
          <span>Add to Cart</span>
        </button>
      </div>

      <div className="product-card-content">
        <span className="product-card-category">{categoryName}</span>
        <h3 className="product-card-title">{productName}</h3>

        <div className="product-card-rating">
          <div className="product-card-stars">
            {[...Array(5)].map((_, i) => (
              <svg key={i} width="14" height="14" viewBox="0 0 24 24"
                fill={i < Math.floor(rating) ? "#FF3B30" : "#666"}>
                <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
              </svg>
            ))}
          </div>
          <span className="product-card-reviews">({sold.toLocaleString()})</span>
        </div>

        <div className="product-card-price">
          <span className="product-card-price-current">{formatPrice(currentPrice)}</span>
          {originalPrice > currentPrice && (
            <span className="product-card-price-original">{formatPrice(originalPrice)}</span>
          )}
        </div>
      </div>
    </div>
  )
})

ProductCard.displayName = 'ProductCard'
export default ProductCard
