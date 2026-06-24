import React, { useState, useEffect, useMemo, useCallback } from 'react'
import { useSearchParams, useNavigate } from 'react-router-dom'
import { FaCartPlus, FaStar, FaHeart, FaFilter, FaSortAmountDown } from 'react-icons/fa'
import './Products.css'

import API_URL from '../config'

const formatPrice = (price) => {
  return new Intl.NumberFormat('vi-VN').format(price) + ' đ'
}

const Products = () => {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [sortBy, setSortBy] = useState('default')
  const [addedToCart, setAddedToCart] = useState({})

  // Get current category from URL
  const activeCategory = searchParams.get('category') || ''

  // Fetch all data once
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true)
      try {
        const [productsRes, catsRes] = await Promise.all([
          fetch(`${API_URL}/products?limit=200`),
          fetch(`${API_URL}/categories`)
        ])

        const productsData = await productsRes.json()
        const catsData = await catsRes.json()

        // Map category_id to category info for each product
        const catsMap = {}
        ;(catsData.categories || []).forEach(cat => {
          catsMap[cat._id] = cat
          catsMap[String(cat._id)] = cat
        })

        const productsWithCategory = (productsData.products || []).map(p => {
          const catId = p.category_id
          const matchedCat = catsMap[catId] || catsMap[String(catId)]
          return {
            ...p,
            category_slug: matchedCat?.slug || p.category_slug || p.category?.toLowerCase().replace(/\s+/g, '-') || '',
            category_name: matchedCat?.name || p.category_name || p.category || '',
          }
        })

        setProducts(productsWithCategory)
        setCategories(catsData.categories || [])
      } catch (err) {
        console.error('Fetch error:', err)
        setError(err.message)
      }
      setLoading(false)
    }

    fetchData()
  }, [])

  // Memoize filtered + sorted products - chỉ tính lại khi inputs đổi
  const filteredProducts = useMemo(() => {
    let result = [...products]

    if (activeCategory) {
      result = result.filter(p => p.category_slug === activeCategory)
    }

    switch (sortBy) {
      case 'price-asc': result.sort((a, b) => a.price - b.price); break
      case 'price-desc': result.sort((a, b) => b.price - a.price); break
      case 'name': result.sort((a, b) => (a.name || '').localeCompare(b.name || '')); break
      case 'rating': result.sort((a, b) => (b.rating || 0) - (a.rating || 0)); break
      case 'sold': result.sort((a, b) => (b.sold || 0) - (a.sold || 0)); break
      default: break
    }

    return result
  }, [products, activeCategory, sortBy])

  // Memoize category counts - O(1) lookup sau lần đầu
  const categoryCounts = useMemo(() => {
    const counts = { '': products.length }
    for (const cat of categories) {
      counts[cat.slug] = products.filter(p => p.category_slug === cat.slug).length
    }
    return counts
  }, [products, categories])

  // Category click handler
  const handleCategoryClick = useCallback((slug) => {
    if (slug) {
      navigate(`/products?category=${slug}`)
    } else {
      navigate('/products')
    }
  }, [navigate])

  // Add to cart
  const getAuthHeaders = useCallback(() => {
    const token = localStorage.getItem('token')
    return {
      'Content-Type': 'application/json',
      'Authorization': token ? `Bearer ${token}` : '',
    }
  }, [])

  const addToCart = async (product, e) => {
    e.stopPropagation()
    e.preventDefault()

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
        body: JSON.stringify({ product_id: product._id, quantity: 1 }),
      })
      if (!res.ok) {
        const err = await res.json()
        alert(err.error || 'Có lỗi xảy ra')
        return
      }
      setAddedToCart(prev => ({ ...prev, [product._id]: true }))
      setTimeout(() => {
        setAddedToCart(prev => ({ ...prev, [product._id]: false }))
      }, 2000)
      window.dispatchEvent(new Event('cartUpdated'))
    } catch (err) {
      console.error('Add to cart error:', err)
      alert('Có lỗi xảy ra khi thêm vào giỏ hàng')
    }
  }

  // Get category name
  const currentCat = categories.find(c => c.slug === activeCategory)
  const pageTitle = activeCategory ? (currentCat?.name || 'Sản phẩm') : 'Tất cả sản phẩm'

  // Get count for category (memoized)
  const getCategoryCount = (slug) => categoryCounts[slug] || 0

  // Loading
  if (loading) {
    return (
      <div className="shop-page">
        <div className="shop-loading">
          <div className="shop-spinner"></div>
          <span>Đang tải sản phẩm...</span>
        </div>
      </div>
    )
  }

  // Error
  if (error) {
    return (
      <div className="shop-page">
        <div className="shop-error">
          <span className="shop-error__icon">⚠️</span>
          <h3>Không thể tải dữ liệu</h3>
          <p>{error}</p>
          <button onClick={() => window.location.reload()}>Thử lại</button>
        </div>
      </div>
    )
  }

  return (
    <div className="shop-page">
      {/* Header */}
      <div className="shop-header">
        <div className="shop-container">
          <div className="shop-header__top">
            <h1 className="shop-header__title">{pageTitle}</h1>
            <div className="shop-sort">
              <FaSortAmountDown />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
              >
                <option value="default">Mặc định</option>
                <option value="price-asc">Giá: Thấp → Cao</option>
                <option value="price-desc">Giá: Cao → Thấp</option>
                <option value="sold">Bán chạy</option>
                <option value="rating">Đánh giá cao</option>
              </select>
            </div>
          </div>
          <p className="shop-header__result">
            <strong>{filteredProducts.length}</strong> sản phẩm
          </p>
        </div>
      </div>

      {/* Content */}
      <div className="shop-container">
        <div className="shop-content">

          {/* Sidebar */}
          <aside className="shop-sidebar">
            <div className="shop-sidebar__header">
              <FaFilter />
              <span>Danh mục</span>
            </div>
            <ul className="shop-sidebar__menu">
              <li>
                <button
                  className={`shop-sidebar__item ${!activeCategory ? 'active' : ''}`}
                  onClick={() => handleCategoryClick('')}
                >
                  <span>Tất cả sản phẩm</span>
                  <span className="shop-sidebar__count">{getCategoryCount('')}</span>
                </button>
              </li>
              {categories.map(cat => (
                <li key={cat._id}>
                  <button
                    className={`shop-sidebar__item ${activeCategory === cat.slug ? 'active' : ''}`}
                    onClick={() => handleCategoryClick(cat.slug)}
                  >
                    <span>{cat.name}</span>
                    <span className="shop-sidebar__count">{getCategoryCount(cat.slug)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </aside>

          {/* Products Grid */}
          <section className="shop-products">
            {filteredProducts.length > 0 ? (
              <div className="shop-products__grid">
                {filteredProducts.map(product => {
                  const discount = product.original_price
                    ? Math.round((product.original_price - product.price) / product.original_price * 100)
                    : 0
                  const isAdded = addedToCart[product._id] || addedToCart[product.id]

                  return (
                    <div
                      key={product._id || product.id}
                      className={`shop-card ${(product.stock || 0) <= 0 ? 'out-of-stock' : ''}`}
                      onClick={() => navigate(`/product/${product._id || product.id}`)}
                    >
                      <div className="shop-card__image">
                        <img
                          src={product.images?.[0] || 'https://via.placeholder.com/300x300/f5f5f5/999?text=No+Image'}
                          alt={product.name}
                          loading="lazy"
                          decoding="async"
                          onError={(e) => {
                            e.target.src = 'https://via.placeholder.com/300x300/f5f5f5/999?text=No+Image'
                          }}
                        />
                        {discount > 0 && (
                          <span className="shop-card__badge">-{discount}%</span>
                        )}
                        {product.is_featured && (
                          <span className="shop-card__badge shop-card__badge--hot">HOT</span>
                        )}
                        {(product.stock || 0) <= 0 && (
                          <span className="shop-card__badge shop-card__badge--oos">Hết hàng</span>
                        )}
                        {(product.stock || 0) > 0 && (product.stock || 0) <= 10 && (
                          <span className="shop-card__badge shop-card__badge--low">Còn {product.stock}</span>
                        )}
                        <div className="shop-card__overlay">
                          <button
                            className={`shop-card__action ${(product.stock || 0) <= 0 ? 'disabled' : ''}`}
                            onClick={(e) => {
                              if ((product.stock || 0) <= 0) return
                              addToCart(product, e)
                            }}
                          >
                            <FaCartPlus />
                          </button>
                          <button className="shop-card__action">
                            <FaHeart />
                          </button>
                        </div>
                      </div>
                      <div className="shop-card__body">
                        <span className="shop-card__category">{product.category_name || product.category || ''}</span>
                        <h3 className="shop-card__name">{product.name}</h3>
                        <div className="shop-card__rating">
                          {[...Array(5)].map((_, i) => (
                            <FaStar
                              key={i}
                              size={11}
                              className={i < Math.floor(product.rating || 4) ? 'active' : ''}
                            />
                          ))}
                          <span className="shop-card__sold">{product.sold?.toLocaleString() || 0} đã bán</span>
                        </div>
                        <div className="shop-card__footer">
                          <div className="shop-card__price">
                            <span className="shop-card__price-current">{formatPrice(product.price)}</span>
                            {product.original_price > product.price && (
                              <span className="shop-card__price-old">{formatPrice(product.original_price)}</span>
                            )}
                          </div>
                          <button
                            className={`shop-card__btn ${isAdded ? 'added' : ''}`}
                            onClick={(e) => addToCart(product, e)}
                          >
                            <FaCartPlus />
                            {isAdded ? 'Đã thêm' : 'Thêm vào giỏ'}
                          </button>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            ) : (
              <div className="shop-empty">
                <span className="shop-empty__icon">📦</span>
                <h3>Không có sản phẩm nào</h3>
                <p>Thử chọn danh mục khác</p>
                <button onClick={() => handleCategoryClick('')}>Xem tất cả</button>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  )
}

export default Products
