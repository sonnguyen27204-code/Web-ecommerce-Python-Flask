import axios from 'axios'
import API_URL from '../config'

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json'
  }
})

// Request interceptor - Add token to requests
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

// Response interceptor - Handle errors
api.interceptors.response.use(
  (response) => {
    return response
  },
  (error) => {
    if (error.response?.status === 401) {
      const code = error.response?.data?.code
      const msg = error.response?.data?.message || error.response?.data?.error

      localStorage.removeItem('token')
      localStorage.removeItem('user')

      if (code === 'ACCOUNT_DISABLED') {
        const encodedMsg = encodeURIComponent(msg || 'Tài khoản của bạn đã bị vô hiệu hóa bởi quản trị viên.')
        window.location.href = `/login?error=disabled&msg=${encodedMsg}`
      } else if (code === 'TOKEN_REVOKED' || code === 'TOKEN_VERSION_INVALID' || code === 'ROLE_CHANGED') {
        const encodedMsg = encodeURIComponent(msg || 'Phiên làm việc của bạn đã bị kết thúc.')
        window.location.href = `/login?error=revoked&msg=${encodedMsg}`
      } else if (code === 'TOKEN_EXPIRED') {
        window.location.href = '/login?error=expired'
      } else {
        window.location.href = '/login'
      }
    }
    return Promise.reject(error)
  }
)

// ============ AUTH SERVICE ============
export const authService = {
  login: (email, password) => api.post('/auth/login', { email, password }),
  register: (data) => api.post('/auth/register', data),
  logout: async () => {
    try {
      await api.post('/auth/logout')
    } catch (e) {
      // ignore
    }
    localStorage.removeItem('token')
    localStorage.removeItem('user')
  },
  getCurrentUser: () => api.get('/auth/me'),
  refreshToken: () => api.post('/auth/refresh'),
  checkStatus: () => api.get('/auth/me')
}

// ============ USER SERVICE ============
export const userService = {
  getProfile: () => api.get('/users/profile'),
  updateProfile: (data) => api.put('/users/profile', data),
  changePassword: (data) => api.put('/users/password', data),
  getAll: (params) => api.get('/users', { params }),
  getStats: () => api.get('/users/stats'),
  getById: (id) => api.get(`/users/${id}`),
  update: (id, data) => api.put(`/users/${id}`, data),
  delete: (id) => api.delete(`/users/${id}`),
  forceLogout: (id) => api.post(`/users/${id}/force-logout`)
}

// ============ PRODUCT SERVICE ============
export const productService = {
  getAll: (params) => api.get('/products', { params }),
  getById: (id) => api.get(`/products/${id}`),
  getBySlug: (slug) => api.get(`/products/slug/${slug}`),
  getFeatured: () => api.get('/products/featured'),
  getNewArrivals: () => api.get('/products/new-arrivals'),
  create: (data) => api.post('/products', data),
  update: (id, data) => api.put(`/products/${id}`, data),
  delete: (id) => api.delete(`/products/${id}`),
  bulkCreate: (products) => api.post('/products/bulk', { products })
}

// ============ CATEGORY SERVICE ============
export const categoryService = {
  getAll: () => api.get('/categories'),
  getAllWithCount: () => api.get('/categories/all'),
  getTree: () => api.get('/categories/tree'),
  getById: (id) => api.get(`/categories/${id}`),
  getBySlug: (slug) => api.get(`/categories/slug/${slug}`),
  create: (data) => api.post('/categories', data),
  update: (id, data) => api.put(`/categories/${id}`, data),
  delete: (id) => api.delete(`/categories/${id}`)
}

// ============ ORDER SERVICE ============
export const orderService = {
  getAll: (params) => api.get('/orders', { params }),
  getMyOrders: (params) => api.get('/orders/my-orders', { params }),
  getById: (id) => api.get(`/orders/${id}`),
  create: (data) => api.post('/orders', data),
  updateStatus: (id, data) => api.put(`/orders/${id}/status`, data),
  updatePayment: (id, data) => api.put(`/orders/${id}/payment`, data),
  cancel: (id) => api.put(`/orders/${id}/cancel`),
  getStats: () => api.get('/orders/stats'),
  getRevenue: (params) => api.get('/orders/revenue', { params })
}

// ============ CART SERVICE (Local Storage) ============
export const cartService = {
  get: () => {
    const cart = localStorage.getItem('cart')
    return Promise.resolve({ data: cart ? JSON.parse(cart) : [] })
  },
  save: (cartItems) => {
    localStorage.setItem('cart', JSON.stringify(cartItems))
    return Promise.resolve({ data: cartItems })
  }
}

// ============ ADDRESS SERVICE ============
export const addressService = {
  getAll: () => api.get('/addresses'),
  getById: (id) => api.get(`/addresses/${id}`),
  create: (data) => api.post('/addresses', data),
  update: (id, data) => api.put(`/addresses/${id}`, data),
  delete: (id) => api.delete(`/addresses/${id}`),
  setDefault: (id) => api.put(`/addresses/${id}/default`)
}

// ============ ANALYTICS SERVICE ============
export const analyticsService = {
  getDashboard: () => api.get('/analytics/dashboard'),
  getTopProducts: (params) => api.get('/analytics/top-products', { params }),
  getRevenue: (params) => api.get('/analytics/revenue', { params }),
  getActivity: (params) => api.get('/analytics/activity', { params }),
  exportOrders: (params) => api.get('/analytics/export/orders', { params }),

  // Revenue Report (Báo cáo doanh thu chi tiết)
  getRevenueSummary: (params) => api.get('/analytics/revenue/summary', { params }),
  getRevenueDaily: (params) => api.get('/analytics/revenue/daily', { params }),
  getRevenueMonthly: (params) => api.get('/analytics/revenue/monthly', { params }),
  getRevenueByCategory: (params) => api.get('/analytics/revenue/by-category', { params }),
  getRevenueHeatmap: (params) => api.get('/analytics/revenue/heatmap', { params }),
  exportRevenueExcel: (params) => api.get('/analytics/export/revenue', { params, responseType: 'blob' })
}

// ============ COUPON SERVICE ============
export const couponService = {
  validate: (code) => api.post('/coupons/validate', { code }),
  getAll: (params) => api.get('/coupons', { params }),
  getById: (id) => api.get(`/coupons/${id}`),
  create: (data) => api.post('/coupons', data),
  update: (id, data) => api.put(`/coupons/${id}`, data),
  delete: (id) => api.delete(`/coupons/${id}`),
  toggle: (id) => api.put(`/coupons/${id}/toggle`)
}

// ============ REVIEW SERVICE ============
export const reviewService = {
  getAll: (params) => api.get('/reviews', { params }),
  create: (data) => api.post('/reviews', data),
  delete: (id) => api.delete(`/reviews/${id}`),
  getAllAdmin: (params) => api.get('/reviews/admin/all', { params }),
  getStats: () => api.get('/reviews/admin/stats'),
  approve: (id) => api.put(`/reviews/admin/${id}/approve`),
  reject: (id) => api.put(`/reviews/admin/${id}/reject`),
  adminDelete: (id) => api.delete(`/reviews/admin/${id}`)
}

export default api
