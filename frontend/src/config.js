// Centralized API config - tất cả file import từ đây thay vì hardcode
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001/api'

export default API_URL
