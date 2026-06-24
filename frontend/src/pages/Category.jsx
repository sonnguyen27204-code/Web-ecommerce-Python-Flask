import React, { useState, useEffect } from 'react'
import { useSearchParams, Link, useParams } from 'react-router-dom'
import { Swiper, SwiperSlide } from 'swiper/react'
import { Navigation, Pagination } from 'swiper/modules'
import 'swiper/css'
import 'swiper/css/navigation'
import 'swiper/css/pagination'
import { productService, categoryService } from '../services/api'
import { getCategoryTheme } from '../categoryThemes'
import ProductCard from '../components/ProductCard'

/** Nhãn chủ đề con hiển thị bên dưới hero fashion */
const fashionSubTags = [
  'Tất cả', 'Áo thun', 'Áo sơ mi', 'Áo hoodie', 'Quần dài',
  'Quần short', 'Jackets', 'Bộ đồ thể thao', 'Đồ mặc nhà',
]

const Category = () => {
  const [searchParams] = useSearchParams()
  const { slug: routeSlug } = useParams()
  const [loading, setLoading] = useState(true)
  const [viewMode, setViewMode] = useState('grid')
  const [sortBy, setSortBy] = useState('default')
  const [priceRange, setPriceRange] = useState('all')
  const [filteredProducts, setFilteredProducts] = useState([])
  const [allProducts, setAllProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [activeTag, setActiveTag] = useState('Tất cả')
  const [pagination, setPagination] = useState({ page: 1, pages: 0, total: 0 })

  const effectiveCategorySlug = routeSlug || searchParams.get('category')
  const searchQuery = searchParams.get('search')

  const category = categories.find(c => c.slug === effectiveCategorySlug)
  const theme = getCategoryTheme(searchQuery ? null : effectiveCategorySlug)
  const showCategoryHero = Boolean(effectiveCategorySlug && !searchQuery)
  const isFashion = showCategoryHero &&
    (effectiveCategorySlug === 'thoi-trang-nam' || effectiveCategorySlug === 'thoi-trang-nu')
  const hideHeroWatermark = Boolean(theme.hideWatermark)

  useEffect(() => {
    fetchCategories()
  }, [])

  useEffect(() => {
    if (categories.length > 0) {
      fetchProducts()
    }
  }, [effectiveCategorySlug, searchQuery, sortBy, priceRange, pagination.page, categories.length])

  const fetchCategories = async () => {
    try {
      const res = await categoryService.getAll()
      setCategories(res.data.categories || [])
    } catch (error) {
      console.error('Error fetching categories:', error)
    }
  }

  const fetchProducts = async () => {
    try {
      setLoading(true)
      const params = {
        page: pagination.page,
        limit: 12,
      }

      if (searchQuery) {
        params.search = searchQuery
      } else if (effectiveCategorySlug) {
        // Tìm category_id từ slug
        const cat = categories.find(c => c.slug === effectiveCategorySlug)
        if (cat) {
          params.category_id = cat._id
        }
      }

      if (priceRange !== 'all') {
        switch (priceRange) {
          case 'under5': params.max_price = 5000000; break
          case '5to15': params.min_price = 5000000; params.max_price = 15000000; break
          case '15to30': params.min_price = 15000000; params.max_price = 30000000; break
          case 'over30': params.min_price = 30000000; break
        }
      }

      if (sortBy !== 'default') {
        params.sort_by = sortBy.replace('-asc', '').replace('-desc', '')
        params.sort_order = sortBy.endsWith('-asc') ? 'asc' : 'desc'
      }

      const res = await productService.getAll(params)
      setFilteredProducts(res.data.products || [])
      setAllProducts(res.data.products || [])
      setPagination({
        page: res.data.page || 1,
        pages: res.data.pages || 0,
        total: res.data.total || 0
      })
    } catch (error) {
      console.error('Error fetching products:', error)
    } finally {
      setLoading(false)
    }
  }

  const getPageTitle = () => {
    if (searchQuery) return `Kết quả tìm kiếm: "${searchQuery}"`
    return category?.name || 'Tất cả sản phẩm'
  }

  const categoryTitle = category?.name || (effectiveCategorySlug ? 'Danh mục' : null)

  return (
    <div className={`category-page ${theme.pageClass}${searchQuery ? ' cat-page--search' : ''}`}>

      {/* ===== Hero ===== */}
      {showCategoryHero && effectiveCategorySlug === 'thoi-trang-nam' && (
        <div className="techwear-hero-wrap">
          <div className="techwear-hero-img-wrap">
            <img src={theme.heroImage} alt="" className="techwear-hero-img" />
            <div className="techwear-hero-overlay" />
          </div>
        </div>
      )}

      {showCategoryHero && effectiveCategorySlug !== 'thoi-trang-nam' && (
        <div
          className={`cat-hero${effectiveCategorySlug === 'thoi-trang-nam' ? ' cat-hero--techwear' : ''}`}
          style={{ ['--cat-hero-min']: theme.heroHeight }}
        >
          {!hideHeroWatermark && (
            <div className="cat-hero__watermark" aria-hidden="true">
              <span className="cat-hero__watermark-line">{theme.watermark}</span>
              <span className="cat-hero__watermark-sub">{theme.watermarkSub}</span>
            </div>
          )}

          {theme.heroImage && (
            <img src={theme.heroImage} alt="" className="cat-hero__img" />
          )}

          {/* Overlay gradient */}
          <div className="cat-hero__overlay">
            <div className="cat-hero__content">
              <h1 className="cat-hero__title">{categoryTitle}</h1>
              <p className="cat-hero__count">{filteredProducts.length} sản phẩm</p>
            </div>
          </div>
        </div>
      )}

      {/* ===== Thanh nhãn chủ đề (fashion) ===== */}
      {isFashion && (
        <div className="cat-tag-bar">
          <div className="cat-tag-bar__inner">
            {fashionSubTags.map(tag => (
              <button
                key={tag}
                className={`cat-tag ${activeTag === tag ? 'cat-tag--active' : ''}`}
                onClick={() => setActiveTag(tag)}
              >
                {tag}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ===== Nội dung chính ===== */}
      <div className="container">
        {/* Breadcrumb (không hiện khi có hero fashion) */}
        {!isFashion && (
          <nav className="breadcrumb">
            <Link to="/" className="breadcrumb-item">Trang chủ</Link>
            {category && (
              <>
                <span className="breadcrumb-separator">/</span>
                <Link to="/products" className="breadcrumb-item">Sản phẩm</Link>
                <span className="breadcrumb-separator">/</span>
                <span className="breadcrumb-item active">{category.name}</span>
              </>
            )}
            {searchQuery && (
              <>
                <span className="breadcrumb-separator">/</span>
                <span className="breadcrumb-item active">Tìm kiếm</span>
              </>
            )}
          </nav>
        )}

      {/* ===== Nội dung chính ===== */}
        <div className="category-toolbar">
          <div className="toolbar-left">
            <div className="toolbar-info">
              <h1 className="toolbar-title">{getPageTitle()}</h1>
              <span className="toolbar-count">{filteredProducts.length} sản phẩm</span>
            </div>
          </div>
          <div className="toolbar-right">
            <div className="filter-group">
              <select className="form-input form-select" value={priceRange} onChange={(e) => setPriceRange(e.target.value)}>
                <option value="all">Mọi giá</option>
                <option value="under5">Dưới 5 triệu</option>
                <option value="5to15">5 - 15 triệu</option>
                <option value="15to30">15 - 30 triệu</option>
                <option value="over30">Trên 30 triệu</option>
              </select>
            </div>
            <div className="filter-group">
              <select className="form-input form-select" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
                <option value="default">Mặc định</option>
                <option value="price-asc">Giá: Thấp → Cao</option>
                <option value="price-desc">Giá: Cao → Thấp</option>
                <option value="best-selling">Bán chạy nhất</option>
                <option value="rating">Đánh giá cao</option>
              </select>
            </div>
            <div className="view-toggles">
              <button
                className={`view-toggle-btn ${viewMode === 'grid' ? 'active' : ''}`}
                onClick={() => setViewMode('grid')}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                  <rect x="3" y="3" width="7" height="7" rx="1"/>
                  <rect x="14" y="3" width="7" height="7" rx="1"/>
                  <rect x="3" y="14" width="7" height="7" rx="1"/>
                  <rect x="14" y="14" width="7" height="7" rx="1"/>
                </svg>
              </button>
              <button
                className={`view-toggle-btn ${viewMode === 'slider' ? 'active' : ''}`}
                onClick={() => setViewMode('slider')}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                  <rect x="3" y="4" width="6" height="16" rx="1"/>
                  <rect x="11" y="4" width="6" height="16" rx="1"/>
                  <rect x="19" y="4" width="2" height="16" rx="1"/>
                </svg>
              </button>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="loading-spinner">
            <div className="spinner"></div>
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">
              <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
              </svg>
            </div>
            <h3 className="empty-state-title">Không tìm thấy sản phẩm</h3>
            <p className="empty-state-description">Thử thay đổi bộ lọc hoặc từ khóa tìm kiếm.</p>
            <button className="btn btn-primary" onClick={() => { setPriceRange('all'); setSortBy('default'); }}>
              Đặt lại bộ lọc
            </button>
          </div>
        ) : viewMode === 'grid' ? (
          <div className="product-grid">
            {filteredProducts.map(product => (
              <ProductCard key={product._id || product.id} product={product} />
            ))}
          </div>
        ) : (
          <Swiper
            modules={[Navigation, Pagination]}
            spaceBetween={16}
            navigation
            pagination={{ clickable: true }}
            breakpoints={{
              320: { slidesPerView: 1.5 },
              480: { slidesPerView: 2 },
              640: { slidesPerView: 2.5 },
              768: { slidesPerView: 3 },
              1024: { slidesPerView: 4 },
              1280: { slidesPerView: 5 },
            }}
            className="product-swiper"
          >
            {filteredProducts.map(product => (
              <SwiperSlide key={product._id || product.id}>
                <ProductCard product={product} />
              </SwiperSlide>
            ))}
          </Swiper>
        )}
      </div>
    </div>
  )
}

export default Category
