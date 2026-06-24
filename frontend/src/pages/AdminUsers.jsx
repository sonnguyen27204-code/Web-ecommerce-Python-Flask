import React, { useState, useEffect, useCallback } from 'react';
import {
  FaUsers, FaUserShield, FaUserCheck, FaUserTimes, FaSearch,
  FaEdit, FaTrash, FaSync, FaTimes, FaCheck, FaExclamationTriangle,
  FaChevronLeft, FaChevronRight, FaFilter, FaEnvelope, FaPhone, FaCalendarAlt
} from 'react-icons/fa';
import { userService } from '../services/api';
import './AdminUsers.css';

const ROLE_LABELS = {
  admin: { label: 'Admin', color: '#FF3B30', bg: '#FFE5E3' },
  user: { label: 'Khách hàng', color: '#0066FF', bg: '#E0EBFF' }
};

const formatDateVI = (isoStr) => {
  if (!isoStr) return '—';
  try {
    const d = new Date(isoStr);
    if (isNaN(d.getTime())) return '—';
    return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  } catch {
    return '—';
  }
};

const StatCard = ({ label, value, icon, color, suffix = '' }) => (
  <div className="au-stat-card" style={{ borderTop: `3px solid ${color}` }}>
    <div className="au-stat-card__icon" style={{ background: `${color}20`, color }}>
      {icon}
    </div>
    <div className="au-stat-card__body">
      <p className="au-stat-card__label">{label}</p>
      <h3 className="au-stat-card__value">{value}{suffix}</h3>
    </div>
  </div>
);

const EditUserModal = ({ user, currentUserId, onClose, onSaved }) => {
  const [form, setForm] = useState({
    full_name: user.full_name || '',
    email: user.email || '',
    phone: user.phone || '',
    role: user.role || 'user',
    is_active: user.is_active !== false
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    try {
      await userService.update(user._id, form);
      onSaved();
      onClose();
    } catch (e) {
      setError(e.response?.data?.error || e.message || 'Lỗi không xác định');
    }
    setSaving(false);
  };

  const isSelf = user._id === currentUserId;

  return (
    <div className="au-modal-overlay" onClick={onClose}>
      <div className="au-modal" onClick={e => e.stopPropagation()}>
        <div className="au-modal__header">
          <h3><FaEdit /> Sửa thông tin User</h3>
          <button className="au-modal__close" onClick={onClose}><FaTimes /></button>
        </div>

        <div className="au-modal__body">
          <div className="au-modal__userinfo">
            <div className="au-modal__avatar">
              {(user.full_name || user.username || '?').charAt(0).toUpperCase()}
            </div>
            <div>
              <h4>{user.full_name || user.username}</h4>
              <span>@{user.username}</span>
              {isSelf && <span className="au-modal__self-badge">Đây là bạn</span>}
            </div>
          </div>

          <div className="au-form-grid">
            <div className="au-form-group">
              <label>Họ tên</label>
              <input
                type="text"
                value={form.full_name}
                onChange={e => setForm({ ...form, full_name: e.target.value })}
                placeholder="Nhập họ tên"
              />
            </div>

            <div className="au-form-group">
              <label>Email</label>
              <input
                type="email"
                value={form.email}
                onChange={e => setForm({ ...form, email: e.target.value })}
                placeholder="email@example.com"
              />
            </div>

            <div className="au-form-group">
              <label>Số điện thoại</label>
              <input
                type="text"
                value={form.phone}
                onChange={e => setForm({ ...form, phone: e.target.value })}
                placeholder="0123456789"
              />
            </div>

            <div className="au-form-group">
              <label>Vai trò</label>
              <select
                value={form.role}
                onChange={e => setForm({ ...form, role: e.target.value })}
                disabled={isSelf}
                title={isSelf ? 'Không thể đổi vai trò của chính bạn' : ''}
              >
                <option value="user">Khách hàng (User)</option>
                <option value="admin">Quản trị viên (Admin)</option>
              </select>
            </div>
          </div>

          <div className="au-form-group au-form-group--full">
            <label>Trạng thái tài khoản</label>
            <div className="au-toggle-group">
              <button
                type="button"
                className={`au-toggle-btn ${form.is_active ? 'active' : ''}`}
                onClick={() => !isSelf && setForm({ ...form, is_active: true })}
                disabled={isSelf}
              >
                <FaUserCheck /> Hoạt động
              </button>
              <button
                type="button"
                className={`au-toggle-btn au-toggle-btn--danger ${!form.is_active ? 'active' : ''}`}
                onClick={() => !isSelf && setForm({ ...form, is_active: false })}
                disabled={isSelf}
              >
                <FaUserTimes /> Vô hiệu hóa
              </button>
            </div>
          </div>

          {error && (
            <div className="au-form-error">
              <FaExclamationTriangle /> {error}
            </div>
          )}
        </div>

        <div className="au-modal__footer">
          <button className="au-btn au-btn--ghost" onClick={onClose} disabled={saving}>
            Hủy
          </button>
          <button className="au-btn au-btn--primary" onClick={handleSave} disabled={saving}>
            {saving ? 'Đang lưu...' : (<><FaCheck /> Lưu thay đổi</>)}
          </button>
        </div>
      </div>
    </div>
  );
};

const ConfirmDeleteModal = ({ user, onClose, onConfirm }) => {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState(null);

  const handleDelete = async () => {
    setDeleting(true);
    setError(null);
    try {
      await onConfirm();
    } catch (e) {
      setError(e.response?.data?.error || e.message || 'Lỗi không xác định');
      setDeleting(false);
    }
  };

  return (
    <div className="au-modal-overlay" onClick={onClose}>
      <div className="au-modal au-modal--sm" onClick={e => e.stopPropagation()}>
        <div className="au-modal__header au-modal__header--danger">
          <h3><FaTrash /> Xác nhận xóa</h3>
          <button className="au-modal__close" onClick={onClose}><FaTimes /></button>
        </div>
        <div className="au-modal__body">
          <p>Bạn có chắc chắn muốn <strong>xóa vĩnh viễn</strong> tài khoản:</p>
          <div className="au-confirm-user">
            <strong>{user.full_name || user.username}</strong>
            <span>@{user.username} • {user.email}</span>
          </div>
          <p className="au-confirm-warning">
            <FaExclamationTriangle /> Hành động này không thể hoàn tác!
          </p>
          {error && <div className="au-form-error"><FaExclamationTriangle /> {error}</div>}
        </div>
        <div className="au-modal__footer">
          <button className="au-btn au-btn--ghost" onClick={onClose} disabled={deleting}>Hủy</button>
          <button className="au-btn au-btn--danger" onClick={handleDelete} disabled={deleting}>
            {deleting ? 'Đang xóa...' : (<><FaTrash /> Xóa vĩnh viễn</>)}
          </button>
        </div>
      </div>
    </div>
  );
};

const AdminUsers = () => {
  const [users, setUsers] = useState([]);
  const [stats, setStats] = useState({ total_users: 0, admin_count: 0, regular_users: 0, active_users: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, pages: 0 });
  const [filters, setFilters] = useState({ search: '', role: '', is_active: '' });
  const [editingUser, setEditingUser] = useState(null);
  const [deletingUser, setDeletingUser] = useState(null);

  const currentUser = JSON.parse(localStorage.getItem('user') || '{}');
  const currentUserId = currentUser._id || currentUser.id;

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = {
        page: pagination.page,
        limit: pagination.limit
      };
      if (filters.role) params.role = filters.role;
      if (filters.is_active !== '') params.is_active = filters.is_active;

      const res = await userService.getAll(params);
      let list = res.data?.users || [];
      if (filters.search) {
        const q = filters.search.toLowerCase();
        list = list.filter(u =>
          (u.username || '').toLowerCase().includes(q) ||
          (u.email || '').toLowerCase().includes(q) ||
          (u.full_name || '').toLowerCase().includes(q) ||
          (u.phone || '').toLowerCase().includes(q)
        );
      }
      setUsers(list);
      setPagination(prev => ({
        ...prev,
        total: res.data?.total || 0,
        pages: res.data?.pages || 0
      }));
    } catch (e) {
      console.error('Load users error:', e);
      const msg = e.response?.data?.error || e.message || 'Lỗi tải danh sách user';
      setError(`${msg} (Backend không trả về dữ liệu)`);
      setUsers([]);
      setPagination(prev => ({ ...prev, total: 0, pages: 0 }));
    }
    setLoading(false);
  }, [pagination.page, pagination.limit, filters.role, filters.is_active]);

  const loadStats = useCallback(async () => {
    try {
      const res = await userService.getStats();
      setStats(res.data || { total_users: 0, admin_count: 0, regular_users: 0, active_users: 0 });
    } catch (e) {
      console.error('Load stats error:', e);
    }
  }, []);

  useEffect(() => { loadUsers(); }, [loadUsers]);
  useEffect(() => { loadStats(); }, [loadStats]);

  const handleSaved = async () => {
    await loadUsers();
    await loadStats();
  };

  const handleDelete = async () => {
    await userService.delete(deletingUser._id);
    setDeletingUser(null);
    if (pagination.page > 1 && users.length === 1) {
      setPagination(prev => ({ ...prev, page: prev.page - 1 }));
    } else {
      await loadUsers();
    }
    await loadStats();
  };

  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= pagination.pages) {
      setPagination(prev => ({ ...prev, page: newPage }));
    }
  };

  const resetFilters = () => {
    setFilters({ search: '', role: '', is_active: '' });
    setPagination(prev => ({ ...prev, page: 1 }));
  };

  return (
    <div className="au-container">
      <div className="au-header">
        <div>
          <h2><FaUsers /> Quản lý tài khoản User</h2>
          <p className="au-header__sub">Xem, sửa, khóa và xóa tài khoản người dùng</p>
        </div>
        <button className="au-btn au-btn--primary" onClick={() => { loadUsers(); loadStats(); }}>
          <FaSync /> Làm mới
        </button>
      </div>

      {/* Stats */}
      <div className="au-stats-grid">
        <StatCard label="Tổng tài khoản" value={stats.total_users} icon={<FaUsers />} color="#0066FF" />
        <StatCard label="Quản trị viên" value={stats.admin_count} icon={<FaUserShield />} color="#FF3B30" />
        <StatCard label="Khách hàng" value={stats.regular_users} icon={<FaUserCheck />} color="#10B981" />
        <StatCard label="Đang hoạt động" value={stats.active_users} icon={<FaCheck />} color="#F59E0B" />
      </div>

      {/* Filters */}
      <div className="au-filters">
        <div className="au-filters__search">
          <FaSearch />
          <input
            type="text"
            placeholder="Tìm theo tên, username, email, SĐT..."
            value={filters.search}
            onChange={e => setFilters({ ...filters, search: e.target.value })}
          />
        </div>
        <div className="au-filters__group">
          <FaFilter />
          <select value={filters.role} onChange={e => { setFilters({ ...filters, role: e.target.value }); setPagination(p => ({ ...p, page: 1 })); }}>
            <option value="">Tất cả vai trò</option>
            <option value="admin">Admin</option>
            <option value="user">User</option>
          </select>
          <select value={filters.is_active} onChange={e => { setFilters({ ...filters, is_active: e.target.value }); setPagination(p => ({ ...p, page: 1 })); }}>
            <option value="">Tất cả trạng thái</option>
            <option value="true">Đang hoạt động</option>
            <option value="false">Vô hiệu hóa</option>
          </select>
          {(filters.search || filters.role || filters.is_active !== '') && (
            <button className="au-btn au-btn--ghost au-btn--sm" onClick={resetFilters}>
              <FaTimes /> Xóa lọc
            </button>
          )}
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="au-error-banner">
          <FaExclamationTriangle /> {error}
          <button onClick={loadUsers}>Thử lại</button>
        </div>
      )}

      {/* Table */}
      <div className="au-table-wrap">
        {loading ? (
          <div className="au-loading">Đang tải...</div>
        ) : users.length === 0 ? (
          <div className="au-empty">
            <FaUsers size={48} />
            <p>Không có user nào</p>
          </div>
        ) : (
          <table className="au-table">
            <thead>
              <tr>
                <th>User</th>
                <th>Liên hệ</th>
                <th>Vai trò</th>
                <th>Trạng thái</th>
                <th>Ngày tạo</th>
                <th>Đăng nhập cuối</th>
                <th style={{ textAlign: 'right' }}>Hành động</th>
              </tr>
            </thead>
            <tbody>
              {users.map(u => {
                const roleInfo = ROLE_LABELS[u.role] || ROLE_LABELS.user;
                const isSelf = u._id === currentUserId;
                return (
                  <tr key={u._id} className={isSelf ? 'au-row-self' : ''}>
                    <td>
                      <div className="au-user-cell">
                        <div className="au-avatar">{(u.full_name || u.username || '?').charAt(0).toUpperCase()}</div>
                        <div>
                          <div className="au-user-cell__name">
                            {u.full_name || u.username}
                            {isSelf && <span className="au-self-badge">Bạn</span>}
                          </div>
                          <div className="au-user-cell__username">@{u.username}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div className="au-contact">
                        <span><FaEnvelope size={11} /> {u.email || '—'}</span>
                        {u.phone && <span><FaPhone size={11} /> {u.phone}</span>}
                      </div>
                    </td>
                    <td>
                      <span className="au-role-badge" style={{ color: roleInfo.color, background: roleInfo.bg }}>
                        {u.role === 'admin' ? <FaUserShield /> : <FaUserCheck />}
                        {roleInfo.label}
                      </span>
                    </td>
                    <td>
                      {u.is_active !== false ? (
                        <span className="au-status au-status--active"><span className="dot" /> Hoạt động</span>
                      ) : (
                        <span className="au-status au-status--inactive"><span className="dot" /> Vô hiệu</span>
                      )}
                    </td>
                    <td className="au-date">
                      <FaCalendarAlt size={11} /> {formatDateVI(u.created_at)}
                    </td>
                    <td className="au-date">
                      {u.last_login ? <><FaCalendarAlt size={11} /> {formatDateVI(u.last_login)}</> : '—'}
                    </td>
                    <td>
                      <div className="au-actions">
                        <button
                          className="au-action-btn au-action-btn--edit"
                          onClick={() => setEditingUser(u)}
                          title="Sửa"
                        >
                          <FaEdit />
                        </button>
                        <button
                          className="au-action-btn au-action-btn--delete"
                          onClick={() => setDeletingUser(u)}
                          disabled={isSelf}
                          title={isSelf ? 'Không thể xóa chính bạn' : 'Xóa'}
                        >
                          <FaTrash />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Pagination */}
      {!loading && users.length > 0 && (
        <div className="au-pagination">
          <span className="au-pagination__info">
            Hiển thị <strong>{((pagination.page - 1) * pagination.limit) + 1}</strong>–
            <strong>{Math.min(pagination.page * pagination.limit, pagination.total)}</strong> /
            <strong> {pagination.total}</strong> user
          </span>
          <div className="au-pagination__controls">
            <button onClick={() => handlePageChange(pagination.page - 1)} disabled={pagination.page <= 1}>
              <FaChevronLeft />
            </button>
            <span>Trang {pagination.page} / {pagination.pages || 1}</span>
            <button onClick={() => handlePageChange(pagination.page + 1)} disabled={pagination.page >= pagination.pages}>
              <FaChevronRight />
            </button>
          </div>
        </div>
      )}

      {editingUser && (
        <EditUserModal
          user={editingUser}
          currentUserId={currentUserId}
          onClose={() => setEditingUser(null)}
          onSaved={handleSaved}
        />
      )}

      {deletingUser && (
        <ConfirmDeleteModal
          user={deletingUser}
          onClose={() => setDeletingUser(null)}
          onConfirm={handleDelete}
        />
      )}
    </div>
  );
};

export default AdminUsers;
