import React from 'react'
import { Link } from 'react-router-dom'
import { FaHome, FaSearch } from 'react-icons/fa'

const NotFound = () => {
  return (
    <div className="page-container">
      <div className="container">
        <div className="empty-state" style={{ minHeight: '60vh', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
          <h1 style={{ fontSize: '120px', fontWeight: 700, color: 'var(--primary)', lineHeight: 1, marginBottom: 'var(--space-md)' }}>
            404
          </h1>
          <h2 className="empty-state-title" style={{ fontSize: 'var(--font-size-2xl)', marginBottom: 'var(--space-md)' }}>
            Trang không tìm thấy
          </h2>
          <p className="empty-state-description" style={{ marginBottom: 'var(--space-xl)' }}>
            Xin lỗi, trang bạn đang tìm kiếm không tồn tại hoặc đã bị di chuyển.
          </p>
          <div className="flex gap-md">
            <Link to="/" className="btn btn-primary btn-lg">
              <FaHome />
              Về trang chủ
            </Link>
            <Link to="/products" className="btn btn-secondary btn-lg">
              <FaSearch />
              Tìm sản phẩm
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}

export default NotFound
