import React, { useState, useEffect, useRef } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { FaSearch, FaShoppingCart, FaUser, FaSignOutAlt, FaHeart, FaChartLine } from 'react-icons/fa'
import API_URL from '../config'

const Navbar = () => {
  const [searchQuery, setSearchQuery] = useState('')
  const [menuOpen, setMenuOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [cartCount, setCartCount] = useState(0)
  const [user, setUser] = useState(null)
  const searchRef = useRef(null)
  const navigate = useNavigate()
  const location = useLocation()

  useEffect(() => {
    const updateCartCount = async () => {
      const token = localStorage.getItem('token')
      if (!token) {
        setCartCount(0)
        return
      }
      try {
        const res = await fetch(`${API_URL}/cart`, {
          headers: {
            'Authorization': `Bearer ${token}`,
          },
        })
        if (res.ok) {
          const data = await res.json()
          setCartCount(data.item_count || 0)
        } else {
          setCartCount(0)
        }
      } catch {
        setCartCount(0)
      }
    }

    updateCartCount()
    window.addEventListener('cartUpdated', updateCartCount)
    return () => window.removeEventListener('cartUpdated', updateCartCount)
  }, [])

  useEffect(() => {
    const token = localStorage.getItem('token')
    const savedUser = localStorage.getItem('user')
    if (token && savedUser) {
      setUser(JSON.parse(savedUser))
    } else {
      setUser(null)
    }
  }, [location.pathname])

  useEffect(() => {
    setMenuOpen(false)
    setSearchOpen(false)
  }, [location.pathname])

  const handleSearch = (e) => {
    e.preventDefault()
    if (searchQuery.trim()) {
      navigate(`/products?search=${encodeURIComponent(searchQuery)}`)
      setSearchQuery('')
      setSearchOpen(false)
    }
  }

  const handleLogout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    setUser(null)
    navigate('/')
  }

  return (
    <header className="predator-header">
      {/* Main Navigation */}
      <nav className="navbar navbar--predator">
        <div className="navbar-predator__inner">
          {/* Mobile Menu Toggle */}
          <button
            type="button"
            className="navbar-predator__burger"
            aria-label="Menu"
            onClick={() => setMenuOpen(!menuOpen)}
          >
            <span />
            <span />
            <span />
          </button>

          {/* Logo */}
          <Link to="/" className="navbar-predator__logo">
            PREDATOR<span>.</span>
          </Link>

          {/* Navigation Links */}
          <div className={`navbar-predator__links ${menuOpen ? 'is-open' : ''}`}>
            <Link to="/" className={`navbar-predator__link ${location.pathname === '/' ? 'active' : ''}`}>Home</Link>
            <Link to="/products" className={`navbar-predator__link ${location.pathname === '/products' ? 'active' : ''}`}>Catalog</Link>
            <Link to="/products?category=gaming" className="navbar-predator__link">Gaming</Link>
            <Link to="/products?category=smartphone" className="navbar-predator__link">Tech</Link>
            <Link to="/products?category=fashion" className="navbar-predator__link">Fashion</Link>
          </div>

          {/* Right Actions */}
          <div className="navbar-predator__actions">
            {/* Search */}
            <div className="navbar-predator__search-wrap">
              <button
                type="button"
                className="navbar-predator__icon-btn"
                aria-label="Search"
                onClick={() => setSearchOpen(!searchOpen)}
              >
                <FaSearch />
              </button>
            </div>

            {/* User */}
            {user ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                {user.role === 'admin' && (
                  <Link
                    to="/admin"
                    className="navbar-predator__icon-btn"
                    aria-label="Admin Dashboard"
                    title="Admin Dashboard"
                    style={{ color: '#FF3B30' }}
                  >
                    <FaChartLine />
                  </Link>
                )}
                <Link to="/profile" className="navbar-predator__icon-btn" aria-label="Account">
                  <FaUser />
                </Link>
                <button
                  className="navbar-predator__icon-btn"
                  onClick={handleLogout}
                  aria-label="Logout"
                >
                  <FaSignOutAlt />
                </button>
              </div>
            ) : (
              <Link to="/login" className="navbar-predator__icon-btn" aria-label="Login">
                <FaUser />
              </Link>
            )}

            {/* Cart */}
            <Link to="/cart" className="navbar-predator__icon-btn" aria-label="Cart" style={{ position: 'relative' }}>
              <FaShoppingCart />
              {cartCount > 0 && (
                <span className="navbar-predator__cart-badge">{cartCount}</span>
              )}
            </Link>
          </div>
        </div>

        {/* Quick Links */}
        <div className="navbar-predator__quick-links">
          <div className="navbar-predator__quick-inner">
            <Link to="/products?sale=true" className="navbar-predator__quick-link navbar-predator__quick-link--sale">
              🔥 Sale
            </Link>
            <Link to="/products?category=gaming" className="navbar-predator__quick-link">Gaming</Link>
            <Link to="/products?category=laptop" className="navbar-predator__quick-link">Laptop</Link>
            <Link to="/products?category=smartphone" className="navbar-predator__quick-link">Smartphone</Link>
            <Link to="/products?category=fashion" className="navbar-predator__quick-link">Fashion</Link>
            <Link to="/products?category=accessories" className="navbar-predator__quick-link">Accessories</Link>
          </div>
        </div>
      </nav>

      {/* Search Overlay */}
      {searchOpen && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0,0,0,0.9)',
          zIndex: 1000,
          display: 'flex',
          justifyContent: 'center',
          paddingTop: '120px'
        }} onClick={() => setSearchOpen(false)}>
          <div style={{
            width: '100%',
            maxWidth: '600px',
            padding: '0 20px'
          }} onClick={e => e.stopPropagation()}>
            <form onSubmit={handleSearch} style={{
              display: 'flex',
              background: '#1A1A1A',
              borderRadius: '8px',
              overflow: 'hidden',
              border: '1px solid #333'
            }}>
              <input
                autoFocus
                type="search"
                placeholder="Search products..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{
                  flex: 1,
                  padding: '16px 20px',
                  background: 'transparent',
                  border: 'none',
                  color: '#fff',
                  fontSize: '16px',
                  outline: 'none'
                }}
              />
              <button
                type="submit"
                style={{
                  padding: '16px 24px',
                  background: '#FF3B30',
                  border: 'none',
                  color: '#fff',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                Search
              </button>
            </form>
          </div>
        </div>
      )}
    </header>
  )
}

export default Navbar
