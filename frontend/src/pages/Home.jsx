import React, { useEffect, useState, useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { FaFire, FaChevronRight, FaChevronLeft, FaShippingFast, FaShieldAlt, FaHeadset, FaTag, FaCartPlus, FaHeart, FaStar } from 'react-icons/fa'
import PredatorProductCard from '../components/PredatorProductCard'
import { formatPrice, calculateDiscount } from '../mockData'

import API_URL from '../config'
const HERO_IMAGES = [
  'https://images.unsplash.com/photo-1441984904996-e0b6ba687e04?w=1400&h=800&fit=crop&q=80',
  'https://images.unsplash.com/photo-1483985988355-763728e1935b?w=1400&h=800&fit=crop&q=80',
  'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=1400&h=800&fit=crop&q=80'
]

const Home = () => {
  const [featured, setFeatured] = useState([])
  const [newArrivals, setNewArrivals] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [timeLeft, setTimeLeft] = useState({ hours: 8, minutes: 42, seconds: 17 })
  const [currentSlide, setCurrentSlide] = useState(0)
  const navigate = useNavigate()

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true)
      try {
        const [featuredRes, newRes, catsRes] = await Promise.all([
          fetch(`${API_URL}/products/featured`),
          fetch(`${API_URL}/products/new-arrivals`),
          fetch(`${API_URL}/categories`)
        ])

        const [featuredData, newData, catsData] = await Promise.all([
          featuredRes.json(),
          newRes.json(),
          catsRes.json()
        ])

        const featuredList = featuredData.products || []
        setFeatured(featuredList)

        const arrivalsList = newData.products || []
        setNewArrivals(arrivalsList)

        setCategories(catsData.categories || [])

        // Flash sale = featured có giảm giá (giờ chỉ từ featured thay vì 50 sp)
        const saleProducts = featuredList
          .filter(p => p.original_price && p.original_price > p.price)
          .sort((a, b) => calculateDiscount(b.original_price, b.price) - calculateDiscount(a.original_price, a.price))
          .slice(0, 6)
        setFlashSale(saleProducts)
      } catch (error) {
        console.error('Error fetching data:', error)
      }
      setLoading(false)
    }
    fetchData()
  }, [])

  const [flashSale, setFlashSale] = useState([])

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft(prev => {
        let { hours, minutes, seconds } = prev
        seconds--
        if (seconds < 0) { seconds = 59; minutes-- }
        if (minutes < 0) { minutes = 59; hours-- }
        if (hours < 0) { hours = 23; minutes = 59; seconds = 59 }
        return { hours, minutes, seconds }
      })
    }, 1000)
    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    const slideTimer = setInterval(() => {
      setCurrentSlide(prev => (prev + 1) % HERO_IMAGES.length)
    }, 5000)
    return () => clearInterval(slideTimer)
  }, [])

  const formatTime = (num) => String(num).padStart(2, '0')
  const nextSlide = () => setCurrentSlide(prev => (prev + 1) % HERO_IMAGES.length)
  const prevSlide = () => setCurrentSlide(prev => (prev - 1 + HERO_IMAGES.length) % HERO_IMAGES.length)

  const suggested = useMemo(() => newArrivals.slice(0, 8), [newArrivals])

  const CATEGORY_ICONS = {
    'Smartphone': '📱', 'Laptop': '💻', 'Tablet': '📲', 'Tai nghe': '🎧',
    'Phu kien': '⌨️', 'Gaming': '🎮', 'Thoi trang nam': '👕', 'Thoi trang nu': '👗',
    'Giay dep': '👟', 'default': '🏷️'
  }

  if (loading) {
    return (
      <div className="home-predator-shell" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh' }}>
        <div style={{ textAlign: 'center', color: '#666' }}>Đang tải...</div>
      </div>
    )
  }

  return (
    <div className="home-predator-shell">
      {/* Hero */}
      <section className="predator-hero">
        <div style={{ position: 'absolute', inset: 0, background: `url(${HERO_IMAGES[currentSlide]}) center/cover`, opacity: 0.3 }} />
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(135deg, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.7) 50%, rgba(0,0,0,0.9) 100%)' }} />
        
        <div style={{ position: 'relative', zIndex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '500px', padding: '60px 20px', textAlign: 'center' }}>
          <h1 className="predator-hero__title">PREDATOR</h1>
          <p className="predator-hero__sub">LIMITED RELEASES • EXCLUSIVE DROPS • PREMIUM QUALITY</p>
          <Link to="/products" className="predator-hero__cta">Shop Now</Link>
        </div>

        <button onClick={prevSlide} style={{ position: 'absolute', left: '20px', top: '50%', transform: 'translateY(-50%)', width: '48px', height: '48px', background: 'rgba(0,0,0,0.5)', border: '1px solid #333', borderRadius: '50%', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', zIndex: 2 }}><FaChevronLeft /></button>
        <button onClick={nextSlide} style={{ position: 'absolute', right: '20px', top: '50%', transform: 'translateY(-50%)', width: '48px', height: '48px', background: 'rgba(0,0,0,0.5)', border: '1px solid #333', borderRadius: '50%', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', zIndex: 2 }}><FaChevronRight /></button>

        <div style={{ position: 'absolute', bottom: '20px', left: '50%', transform: 'translateX(-50%)', display: 'flex', gap: '8px', zIndex: 2 }}>
          {HERO_IMAGES.map((_, index) => (
            <button key={index} onClick={() => setCurrentSlide(index)} style={{ width: index === currentSlide ? '32px' : '8px', height: '8px', borderRadius: '4px', background: index === currentSlide ? '#FF3B30' : '#666', border: 'none', cursor: 'pointer' }} />
          ))}
        </div>
      </section>

      {/* Features */}
      <section style={{ background: '#1A1A1A', borderBottom: '1px solid #333', padding: '16px 0' }}>
        <div className="container">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '20px' }}>
            {[{ icon: <FaShippingFast />, title: 'Free Shipping', desc: 'On orders over 500K' }, { icon: <FaShieldAlt />, title: 'Authentic', desc: '100% Genuine Products' }, { icon: <FaHeadset />, title: '24/7 Support', desc: 'Always Available' }, { icon: <FaTag />, title: 'Daily Deals', desc: 'Save up to 50%' }].map((item, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '8px' }}>
                <div style={{ width: '40px', height: '40px', background: '#FF3B30', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}>{item.icon}</div>
                <div>
                  <div style={{ fontSize: '13px', fontWeight: 600, color: '#fff' }}>{item.title}</div>
                  <div style={{ fontSize: '11px', color: '#666' }}>{item.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Categories */}
      {categories.length > 0 && (
        <section className="predator-section">
          <div className="predator-container">
            <div className="predator-section__head">
              <h2 className="predator-section__title">Danh mục</h2>
              <Link to="/products" className="predator-section__more">Xem tất cả →</Link>
            </div>
            <div className="predator-categories-grid">
              {categories.map((cat) => (
                <button key={cat._id || cat.slug} className="predator-category-card" onClick={() => navigate(`/products?category=${cat.slug}`)}>
                  <span className="predator-category-card__icon">{CATEGORY_ICONS[cat.name] || CATEGORY_ICONS.default}</span>
                  <span className="predator-category-card__name">{cat.name}</span>
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Flash Sale */}
      {flashSale.length > 0 && (
        <section className="predator-section">
          <div className="predator-container">
            <div className="predator-dashboard">
              <div className="predator-dashboard__header">
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <FaFire style={{ fontSize: '20px' }} />
                  <h2 className="predator-dashboard__title">FLASH SALE</h2>
                </div>
                <div className="predator-flash-timer">
                  <span className="predator-flash-timer__label">KẾT THÚC SAU</span>
                  <div className="predator-flash-timer__digits">
                    <span className="predator-flash-timer__block">{formatTime(timeLeft.hours)}</span>
                    <span className="predator-flash-timer__sep">:</span>
                    <span className="predator-flash-timer__block">{formatTime(timeLeft.minutes)}</span>
                    <span className="predator-flash-timer__sep">:</span>
                    <span className="predator-flash-timer__block">{formatTime(timeLeft.seconds)}</span>
                  </div>
                </div>
              </div>
              <div className="predator-dashboard__body">
                <div className="predator-dashboard__grid">
                  {flashSale.map((p) => {
                    const pid = p._id || p.id
                    const discount = calculateDiscount(p.original_price, p.price)
                    return (
                      <Link key={pid} to={`/product/${pid}`} className="predator-dashboard__item">
                        <div className="predator-dashboard__item-img">
                          <img src={p.images?.[0]} alt={p.name} loading="lazy" decoding="async" />
                          <span className="predator-dashboard__item-badge">-{discount}%</span>
                        </div>
                        <div className="predator-dashboard__item-info">
                          <p className="predator-dashboard__item-name">{p.name}</p>
                          <p className="predator-dashboard__item-price">{formatPrice(p.price)}</p>
                          {p.original_price > p.price && <p className="predator-dashboard__item-old">{formatPrice(p.original_price)}</p>}
                        </div>
                      </Link>
                    )
                  })}
                </div>
              </div>
              <div className="predator-dashboard__footer">
                <Link to="/products?sale=true" className="predator-dashboard__link">Xem tất cả khuyến mãi →</Link>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Featured Products */}
      {featured.length > 0 && (
        <section className="predator-section">
          <div className="predator-container">
            <div className="predator-section__head">
              <h2 className="predator-section__title">Sản phẩm nổi bật</h2>
              <Link to="/products" className="predator-section__more">Xem tất cả →</Link>
            </div>
            <div className="predator-product-row">
              {featured.map((p) => (
                <PredatorProductCard key={p._id || p.id} product={p} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Promo */}
      <section style={{ padding: '24px 0' }}>
        <div className="predator-container">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px' }}>
            <div style={{ background: 'linear-gradient(135deg, #1a1a1a 0%, #2d2d2d 100%)', borderRadius: '12px', padding: '32px', textAlign: 'center', border: '1px solid #333' }}>
              <span style={{ display: 'inline-block', background: '#FF3B30', color: 'white', padding: '4px 12px', borderRadius: '4px', fontSize: '10px', fontWeight: 700, letterSpacing: 2, marginBottom: '12px' }}>🔥 HOT</span>
              <h3 style={{ fontSize: '28px', fontWeight: 900, marginBottom: '8px' }}>GIẢM 30%</h3>
              <p style={{ color: '#999', marginBottom: '16px' }}>Cho đơn hàng đầu tiên</p>
              <Link to="/products" className="btn btn-primary">Mua ngay</Link>
            </div>
            <div style={{ background: 'linear-gradient(135deg, #2d2d2d 0%, #1a1a1a 100%)', borderRadius: '12px', padding: '32px', textAlign: 'center', border: '1px solid #333' }}>
              <span style={{ display: 'inline-block', background: '#FF3B30', color: 'white', padding: '4px 12px', borderRadius: '4px', fontSize: '10px', fontWeight: 700, letterSpacing: 2, marginBottom: '12px' }}>🎁 NEW</span>
              <h3 style={{ fontSize: '28px', fontWeight: 900, marginBottom: '8px' }}>FREE SHIP</h3>
              <p style={{ color: '#999', marginBottom: '16px' }}>Mã: PREDATORFREE</p>
              <Link to="/products" className="btn btn-secondary">Sao chép mã</Link>
            </div>
            <div style={{ background: 'linear-gradient(135deg, #3d0000 0%, #1a0000 100%)', borderRadius: '12px', padding: '32px', textAlign: 'center', border: '1px solid #FF3B30' }}>
              <span style={{ display: 'inline-block', background: '#FF3B30', color: 'white', padding: '4px 12px', borderRadius: '4px', fontSize: '10px', fontWeight: 700, letterSpacing: 2, marginBottom: '12px' }}>⭐ VIP</span>
              <h3 style={{ fontSize: '28px', fontWeight: 900, marginBottom: '8px' }}>THÀNH VIÊN</h3>
              <p style={{ color: '#999', marginBottom: '16px' }}>Tích điểm & nhận quà</p>
              <Link to="/register" className="btn btn-primary">Tham gia ngay</Link>
            </div>
          </div>
        </div>
      </section>

      {/* Just For You */}
      {suggested.length > 0 && (
        <section className="predator-section">
          <div className="predator-container">
            <div className="predator-section__head">
              <h2 className="predator-section__title">Dành cho bạn</h2>
              <Link to="/products" className="predator-section__more">Xem thêm →</Link>
            </div>
            <div className="predator-product-row">
              {suggested.map((p) => (
                <PredatorProductCard key={p._id || p.id} product={p} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Brands */}
      <section style={{ padding: '32px 0', background: '#1A1A1A', borderTop: '1px solid #333', borderBottom: '1px solid #333' }}>
        <div className="predator-container">
          <div className="predator-section__head">
            <h2 className="predator-section__title">Thương hiệu</h2>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px' }}>
            {['Apple', 'Samsung', 'Sony', 'Nike', 'Adidas', 'Dell', 'HP', 'Asus'].map((brand) => (
              <div key={brand} style={{ background: '#252525', borderRadius: '8px', padding: '24px', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid #333', cursor: 'pointer' }}>
                <span style={{ fontSize: '14px', fontWeight: 700, color: '#999', letterSpacing: 2, textTransform: 'uppercase' }}>{brand}</span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}

export default Home
