import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { authService } from '../services/api'

/**
 * Hook tự động check user status mỗi N giây.
 * Nếu tài khoản bị vô hiệu hóa, bị đăng xuất, hoặc role bị thay đổi
 * -> redirect về trang login.
 *
 * Sử dụng: trong App.jsx hoặc layout chính.
 */
export function useSessionWatcher(intervalMs = 15000) {
  const navigate = useNavigate()
  const isChecking = useRef(false)

  useEffect(() => {
    const token = localStorage.getItem('token')
    if (!token) return

    const checkSession = async () => {
      if (isChecking.current) return
      isChecking.current = true

      try {
        await authService.checkStatus()
      } catch (err) {
        if (err.response?.status === 401) {
          const code = err.response?.data?.code
          const msg = err.response?.data?.message || err.response?.data?.error

          localStorage.removeItem('token')
          localStorage.removeItem('user')

          if (code === 'ACCOUNT_DISABLED') {
            const encodedMsg = encodeURIComponent(msg || 'Tài khoản của bạn đã bị vô hiệu hóa.')
            navigate(`/login?error=disabled&msg=${encodedMsg}`, { replace: true })
          } else if (code === 'TOKEN_REVOKED' || code === 'TOKEN_VERSION_INVALID' || code === 'ROLE_CHANGED') {
            const encodedMsg = encodeURIComponent(msg || 'Phiên làm việc đã kết thúc.')
            navigate(`/login?error=revoked&msg=${encodedMsg}`, { replace: true })
          } else {
            navigate('/login', { replace: true })
          }
        }
      } finally {
        isChecking.current = false
      }
    }

    const timer = setInterval(checkSession, intervalMs)
    return () => clearInterval(timer)
  }, [navigate, intervalMs])
}