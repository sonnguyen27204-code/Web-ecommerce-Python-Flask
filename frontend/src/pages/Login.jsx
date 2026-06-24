import React, { useState, useEffect } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { FaEye, FaEyeSlash, FaEnvelope, FaLock, FaArrowRight, FaExclamationTriangle } from 'react-icons/fa'
import { authService } from '../services/api'

const Login = () => {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [rememberMe, setRememberMe] = useState(false)
  const [error, setError] = useState('')
  const [warning, setWarning] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  useEffect(() => {
    const errorParam = searchParams.get('error')
    const msgParam = searchParams.get('msg')
    if (errorParam === 'disabled') {
      setWarning(msgParam || 'Tài khoản của bạn đã bị vô hiệu hóa bởi quản trị viên.')
    } else if (errorParam === 'revoked') {
      setWarning(msgParam || 'Phiên đăng nhập của bạn đã bị kết thúc bởi quản trị viên.')
    } else if (errorParam === 'expired') {
      setWarning('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.')
    }
  }, [searchParams])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setWarning('')

    if (!email || !password) {
      setError('Vui lòng điền đầy đủ thông tin')
      return
    }

    setLoading(true)

    try {
      const response = await authService.login(email, password)

      // Lưu token và user vào localStorage
      localStorage.setItem('token', response.data.token)
      localStorage.setItem('user', JSON.stringify(response.data.user))

      setLoading(false)
      navigate('/')
    } catch (err) {
      setLoading(false)
      const code = err.response?.data?.code
      if (code === 'ACCOUNT_DISABLED') {
        setWarning(err.response.data.error || 'Tài khoản đã bị vô hiệu hóa. Vui lòng liên hệ admin.')
      } else if (err.response?.data?.error) {
        setError(err.response.data.error)
      } else {
        setError('Đăng nhập thất bại. Vui lòng thử lại.')
      }
    }
  }

  return (
    <div className="page-container">
      <div className="container" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '70vh' }}>
        <div className="category-card" style={{ padding: 'var(--space-2xl)', maxWidth: '450px', width: '100%' }}>
          <div style={{ textAlign: 'center', marginBottom: 'var(--space-xl)' }}>
            <h1 style={{ fontSize: 'var(--font-size-2xl)', marginBottom: 'var(--space-sm)' }}>
              Chào mừng bạn trở lại
            </h1>
            <p style={{ color: 'var(--text-muted)' }}>
              Đăng nhập để tiếp tục mua sắm
            </p>
          </div>
          
          {warning && (
            <div style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: '10px',
              marginBottom: 'var(--space-lg)',
              padding: '14px 16px',
              background: '#FFF3F2',
              border: '1px solid #FFCDCB',
              borderLeft: '4px solid #FF3B30',
              borderRadius: '8px',
              color: '#C42520',
              fontSize: '14px',
              lineHeight: 1.5
            }}>
              <FaExclamationTriangle style={{ flexShrink: 0, marginTop: '2px' }} />
              <div>
                <strong style={{ display: 'block', marginBottom: '4px' }}>
                  Tài khoản bị vô hiệu hóa
                </strong>
                <span>{warning}</span>
              </div>
            </div>
          )}

          {error && (
            <div className="badge badge-danger" style={{ display: 'block', marginBottom: 'var(--space-lg)', padding: 'var(--space-md)' }}>
              {error}
            </div>
          )}
          
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">Email</label>
              <div style={{ position: 'relative' }}>
                <FaEnvelope style={{ position: 'absolute', left: 'var(--space-md)', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                <input
                  type="email"
                  className="form-input"
                  placeholder="Nhập email của bạn"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  style={{ paddingLeft: '44px' }}
                />
              </div>
            </div>
            
            <div className="form-group">
              <label className="form-label">Mật khẩu</label>
              <div style={{ position: 'relative' }}>
                <FaLock style={{ position: 'absolute', left: 'var(--space-md)', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                <input
                  type={showPassword ? 'text' : 'password'}
                  className="form-input"
                  placeholder="Nhập mật khẩu"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  style={{ paddingLeft: '44px', paddingRight: '44px' }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  style={{
                    position: 'absolute',
                    right: 'var(--space-md)',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    color: 'var(--text-muted)'
                  }}
                >
                  {showPassword ? <FaEyeSlash /> : <FaEye />}
                </button>
              </div>
            </div>
            
            <div className="flex justify-between items-center" style={{ marginBottom: 'var(--space-xl)' }}>
              <label className="flex items-center gap-sm" style={{ cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  style={{ width: '18px', height: '18px' }}
                />
                <span style={{ fontSize: 'var(--font-size-sm)' }}>Ghi nhớ đăng nhập</span>
              </label>
              <Link to="/forgot-password" style={{ color: 'var(--primary)', fontSize: 'var(--font-size-sm)' }}>
                Quên mật khẩu?
              </Link>
            </div>
            
            <button
              type="submit"
              className="btn btn-primary btn-lg"
              style={{ width: '100%', marginBottom: 'var(--space-lg)' }}
              disabled={loading}
            >
              {loading ? (
                <span className="loading-spinner dots">
                  <div className="spinner"></div>
                  <div className="spinner"></div>
                  <div className="spinner"></div>
                </span>
              ) : (
                <>Đăng nhập <FaArrowRight /></>
              )}
            </button>
          </form>
          
          <div style={{ textAlign: 'center', color: 'var(--text-secondary)' }}>
            Chưa có tài khoản?{' '}
            <Link to="/register" style={{ color: 'var(--primary)', fontWeight: 600 }}>
              Đăng ký ngay
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Login
