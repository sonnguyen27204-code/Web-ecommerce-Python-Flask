import { memo, useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { FaHeart } from 'react-icons/fa'
import { formatPrice, calculateDiscount } from '../mockData'
import API_URL from '../config'

const PredatorProductCard = memo(({ product }) => {
  const [wish, setWish] = useState(false)
  const navigate = useNavigate()

  const productId = product._id || product.id
  const productImage = product.images?.[0] || product.image || 'https://via.placeholder.com/300'
  const originalPrice = product.original_price || product.originalPrice
  const currentPrice = product.price
  const productName = product.name

  const discount = originalPrice ? calculateDiscount(originalPrice, currentPrice) : 0

  const addCart = useCallback(async (e) => {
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

  const toggleWish = useCallback((e) => {
    e.stopPropagation()
    e.preventDefault()
    setWish(prev => !prev)
  }, [])

  const openDetail = useCallback(() => navigate(`/product/${productId}`), [productId, navigate])

  return (
    <article
      className="predator-pcard"
      onClick={openDetail}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === 'Enter' && openDetail()}
    >
      <div className="predator-pcard__img-wrap">
        <img src={productImage} alt={productName} loading="lazy" decoding="async" />
        {discount > 0 && <span className="predator-pcard__sale">-{discount}%</span>}
        <button
          type="button"
          className={`predator-pcard__heart ${wish ? 'active' : ''}`}
          onClick={toggleWish}
          aria-label="Wishlist"
        >
          <FaHeart />
        </button>
      </div>
      <div className="predator-pcard__body">
        <h3 className="predator-pcard__name">{productName}</h3>
        <div className="predator-pcard__price-row">
          <span className="predator-pcard__price">{formatPrice(currentPrice)}</span>
          {originalPrice > currentPrice && (
            <span className="predator-pcard__price-old">{formatPrice(originalPrice)}</span>
          )}
        </div>
        <button type="button" className="predator-pcard__quick-add" onClick={addCart}>
          Add to Cart
        </button>
      </div>
    </article>
  )
})

PredatorProductCard.displayName = 'PredatorProductCard'
export default PredatorProductCard
