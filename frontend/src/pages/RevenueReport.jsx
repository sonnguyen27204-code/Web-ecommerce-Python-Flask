import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler
} from 'chart.js';
import { Bar, Line, Doughnut } from 'react-chartjs-2';
import {
  FaChartLine, FaShoppingCart, FaDollarSign, FaArrowUp, FaArrowDown,
  FaCalendarAlt, FaDownload, FaSync, FaExclamationTriangle, FaFire
} from 'react-icons/fa';
import {
  fetchRevenueSummary,
  fetchRevenueDaily,
  fetchRevenueMonthly,
  fetchRevenueByCategory,
  fetchRevenueHeatmap
} from '../store/slices/adminSlice';
import { analyticsService } from '../services/api';
import { formatPrice } from '../mockData';
import './RevenueReport.css';

ChartJS.register(
  CategoryScale, LinearScale, BarElement, LineElement,
  PointElement, ArcElement, Title, Tooltip, Legend, Filler
);

// ===== Helper: format VND =====
const fmtVND = (n) => formatPrice(n || 0);

// ===== Helper: parseISO thay thế date-fns =====
const parseISO = (isoStr) => {
  if (!isoStr) return new Date();
  if (isoStr instanceof Date) return isoStr;
  return new Date(isoStr);
};

// ===== Helper: format ngày tiếng Việt =====
const VI_DAY_NAMES = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
const pad2 = (n) => String(n).padStart(2, '0');
const formatDateVI = (input) => {
  try {
    const d = typeof input === 'string' ? new Date(input) : input;
    if (isNaN(d.getTime())) return String(input);
    return `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}/${d.getFullYear()}`;
  } catch {
    return String(input);
  }
};

// ===== Helper: format date sang yyyy-MM-dd cho input[type=date] =====
const toInputDate = (d) => {
  const date = d instanceof Date ? d : new Date(d);
  if (isNaN(date.getTime())) return '';
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
};

// ===== Helper: subDays thay thế date-fns =====
const subDays = (date, days) => {
  const d = date instanceof Date ? new Date(date) : new Date(date);
  d.setDate(d.getDate() - days);
  return d;
};

// ===== Helper: startOfMonth thay thế date-fns =====
const startOfMonth = (date) => {
  const d = date instanceof Date ? new Date(date) : new Date(date);
  return new Date(d.getFullYear(), d.getMonth(), 1);
};

// ===== Helper: endOfMonth thay thế date-fns =====
const endOfMonth = (date) => {
  const d = date instanceof Date ? new Date(date) : new Date(date);
  return new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59, 999);
};

// ===== Helper: format dd/MM =====
const formatDDMM = (d) => {
  const date = d instanceof Date ? d : new Date(d);
  if (isNaN(date.getTime())) return '';
  return `${pad2(date.getDate())}/${pad2(date.getMonth() + 1)}`;
};

// ===== Component Stat Card =====
const StatCard = ({ label, value, icon, color, growth, suffix = '' }) => {
  const hasGrowth = typeof growth === 'number';
  const isPositive = growth >= 0;
  return (
    <div className="rr-stat-card" style={{ borderTop: `3px solid ${color}` }}>
      <div className="rr-stat-card__icon" style={{ background: `${color}20`, color }}>
        {icon}
      </div>
      <div className="rr-stat-card__body">
        <p className="rr-stat-card__label">{label}</p>
        <h3 className="rr-stat-card__value">
          {value}{suffix}
        </h3>
        {hasGrowth && (
          <p className="rr-stat-card__growth" style={{ color: isPositive ? '#10B981' : '#EF4444' }}>
            {isPositive ? <FaArrowUp size={10} /> : <FaArrowDown size={10} />}
            <span>{Math.abs(growth).toFixed(1)}% so với kỳ trước</span>
          </p>
        )}
      </div>
    </div>
  );
};

// ===== Component Date Range Picker =====
const DateRangePicker = ({ from, to, onChange, presets = [] }) => {
  return (
    <div className="rr-date-picker">
      <div className="rr-date-picker__inputs">
        <label>
          <span>Từ ngày</span>
          <input
            type="date"
            value={toInputDate(from)}
            onChange={e => onChange({ from: parseISO(e.target.value), to })}
            max={toInputDate(to)}
          />
        </label>
        <span className="rr-date-picker__sep">→</span>
        <label>
          <span>Đến ngày</span>
          <input
            type="date"
            value={toInputDate(to)}
            onChange={e => onChange({ from, to: parseISO(e.target.value) })}
            min={toInputDate(from)}
            max={toInputDate(new Date())}
          />
        </label>
      </div>
      <div className="rr-date-picker__presets">
        {presets.map(p => (
          <button key={p.label} onClick={() => onChange({ from: p.from, to: p.to })}>
            {p.label}
          </button>
        ))}
      </div>
    </div>
  );
};

// ===== Component Loading =====
const LoadingBlock = ({ height = 300, text = 'Đang tải...' }) => (
  <div className="rr-loading" style={{ height }}>
    <div className="rr-loading__spinner" />
    <p>{text}</p>
  </div>
);

// ===== Main Component =====
const RevenueReport = () => {
  const dispatch = useDispatch();
  const { revenueReport, revenueLoading } = useSelector(s => s.admin);

  // Default range: 30 ngày gần nhất
  const today = new Date();
  const [dateRange, setDateRange] = useState({
    from: subDays(today, 29),
    to: today
  });
  const [selectedYear, setSelectedYear] = useState(today.getFullYear());
  const [heatmapDays, setHeatmapDays] = useState(30);
  const [exporting, setExporting] = useState(false);

  // Date presets
  const datePresets = useMemo(() => [
    { label: '7 ngày', from: subDays(today, 6), to: today },
    { label: '30 ngày', from: subDays(today, 29), to: today },
    { label: 'Tháng này', from: startOfMonth(today), to: today },
    { label: 'Tháng trước', from: startOfMonth(subDays(startOfMonth(today), 1)), to: endOfMonth(subDays(startOfMonth(today), 1)) },
    { label: '90 ngày', from: subDays(today, 89), to: today }
  ], []);

  // Load data khi date range hoặc year đổi
  const loadAllData = useCallback(() => {
    const from = toInputDate(dateRange.from);
    const to = toInputDate(dateRange.to);
    dispatch(fetchRevenueSummary({ from, to }));
    dispatch(fetchRevenueDaily({ from, to }));
    dispatch(fetchRevenueByCategory({ from, to }));
    dispatch(fetchRevenueMonthly({ year: selectedYear }));
    dispatch(fetchRevenueHeatmap({ days: heatmapDays }));
  }, [dispatch, dateRange, selectedYear, heatmapDays]);

  useEffect(() => {
    loadAllData();
  }, [loadAllData]);

  // ===== Xuất Excel =====
  const handleExportExcel = async () => {
    setExporting(true);
    try {
      const from = toInputDate(dateRange.from);
      const to = toInputDate(dateRange.to);
      const res = await analyticsService.exportRevenueExcel({ from, to });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `bao_cao_doanh_thu_${from}_${to}.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (e) {
      alert('Xuất Excel thất bại: ' + (e.message || 'Lỗi không xác định'));
    }
    setExporting(false);
  };

  // ===== Data cho charts =====
  const dailyChartData = useMemo(() => {
    const data = revenueReport.daily?.data || [];
    return {
      labels: data.map(d => {
        try {
          return formatDDMM(d._id);
        } catch {
          return d._id;
        }
      }),
      datasets: [
        {
          label: 'Doanh thu (VND)',
          data: data.map(d => d.revenue || 0),
          borderColor: '#FF3B30',
          backgroundColor: 'rgba(255, 59, 48, 0.12)',
          fill: true,
          tension: 0.4,
          borderWidth: 2.5,
          pointRadius: 3,
          pointHoverRadius: 6,
          pointBackgroundColor: '#FF3B30',
          yAxisID: 'y'
        },
        {
          label: 'Số đơn hàng',
          data: data.map(d => d.orders || 0),
          borderColor: '#3B82F6',
          backgroundColor: 'rgba(59, 130, 246, 0.08)',
          fill: false,
          tension: 0.4,
          borderWidth: 2,
          pointRadius: 2,
          pointHoverRadius: 5,
          pointBackgroundColor: '#3B82F6',
          yAxisID: 'y1',
          borderDash: [5, 5]
        }
      ]
    };
  }, [revenueReport.daily]);

  const monthlyChartData = useMemo(() => {
    const data = revenueReport.monthly?.data || [];
    return {
      labels: data.map(d => d.name),
      datasets: [
        {
          label: 'Doanh thu (VND)',
          data: data.map(d => d.revenue || 0),
          backgroundColor: data.map((d, i) => {
            if (d.revenue === 0) return '#444';
            const max = Math.max(...data.map(x => x.revenue));
            const ratio = d.revenue / max;
            if (ratio > 0.75) return '#10B981';
            if (ratio > 0.4) return '#3B82F6';
            return '#F59E0B';
          }),
          borderRadius: 6,
          borderSkipped: false
        }
      ]
    };
  }, [revenueReport.monthly]);

  const categoryChartData = useMemo(() => {
    const data = revenueReport.byCategory?.data || [];
    const colors = ['#FF3B30', '#3B82F6', '#10B981', '#F59E0B', '#8B5CF6', '#EC4899', '#06B6D4', '#84CC16', '#F97316', '#6366F1'];
    return {
      labels: data.map(d => d.category),
      datasets: [
        {
          data: data.map(d => d.revenue),
          backgroundColor: data.map((_, i) => colors[i % colors.length]),
          borderColor: '#1A1A1A',
          borderWidth: 2,
          hoverOffset: 8
        }
      ]
    };
  }, [revenueReport.byCategory]);

  // Chart options
  const lineChartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    interaction: { mode: 'index', intersect: false },
    plugins: {
      legend: { position: 'top', labels: { color: '#ccc', font: { size: 12 }, usePointStyle: true, padding: 16 } },
      tooltip: {
        backgroundColor: '#1A1A1A',
        titleColor: '#fff',
        bodyColor: '#ccc',
        borderColor: '#333',
        borderWidth: 1,
        padding: 12,
        callbacks: {
          label: (ctx) => {
            const v = ctx.parsed.y;
            if (ctx.datasetIndex === 0) return ` Doanh thu: ${fmtVND(v)}`;
            return ` Số đơn: ${v}`;
          }
        }
      }
    },
    scales: {
      x: { grid: { color: '#252525' }, ticks: { color: '#888', maxRotation: 0, autoSkip: true, maxTicksLimit: 12 } },
      y: { position: 'left', grid: { color: '#252525' }, ticks: { color: '#10B981', callback: (v) => v >= 1e6 ? (v / 1e6).toFixed(1) + 'M' : v >= 1e3 ? (v / 1e3).toFixed(0) + 'K' : v } },
      y1: { position: 'right', grid: { display: false }, ticks: { color: '#3B82F6' } }
    }
  };

  const monthlyChartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: '#1A1A1A',
        titleColor: '#fff',
        bodyColor: '#ccc',
        borderColor: '#333',
        borderWidth: 1,
        padding: 12,
        callbacks: {
          label: (ctx) => ` Doanh thu: ${fmtVND(ctx.parsed.y)}`
        }
      }
    },
    scales: {
      x: { grid: { display: false }, ticks: { color: '#888', font: { size: 11 } } },
      y: { grid: { color: '#252525' }, ticks: { color: '#888', callback: (v) => v >= 1e6 ? (v / 1e6).toFixed(1) + 'M' : v >= 1e3 ? (v / 1e3).toFixed(0) + 'K' : v } }
    }
  };

  const doughnutOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: 'right', labels: { color: '#ccc', font: { size: 11 }, padding: 10, usePointStyle: true, boxWidth: 8 } },
      tooltip: {
        backgroundColor: '#1A1A1A',
        titleColor: '#fff',
        bodyColor: '#ccc',
        borderColor: '#333',
        borderWidth: 1,
        padding: 12,
        callbacks: {
          label: (ctx) => {
            const total = ctx.dataset.data.reduce((a, b) => a + b, 0);
            const pct = total > 0 ? ((ctx.parsed / total) * 100).toFixed(1) : 0;
            return ` ${ctx.label}: ${fmtVND(ctx.parsed)} (${pct}%)`;
          }
        }
      }
    }
  };

  // ===== Heatmap data =====
  const heatmapData = revenueReport.heatmap;
  const heatmapMax = heatmapData?.max_orders || 1;

  const getHeatColor = (orders) => {
    if (!orders || orders === 0) return '#1A1A1A';
    const ratio = orders / heatmapMax;
    if (ratio > 0.75) return '#FF3B30';
    if (ratio > 0.5) return '#F59E0B';
    if (ratio > 0.25) return '#10B981';
    if (ratio > 0) return '#3B82F6';
    return '#1A1A1A';
  };

  const summary = revenueReport.summary;
  const daily = revenueReport.daily;
  const monthly = revenueReport.monthly;
  const byCategory = revenueReport.byCategory;

  return (
    <div className="rr-container">
      {/* Header */}
      <div className="rr-header">
        <div>
          <h2 className="rr-header__title">
            <FaChartLine /> Báo cáo doanh thu
          </h2>
          <p className="rr-header__subtitle">
            Phân tích chi tiết doanh thu theo ngày, tháng, danh mục và giờ bán hàng
          </p>
        </div>
        <div className="rr-header__actions">
          <button className="rr-btn rr-btn--secondary" onClick={loadAllData} disabled={Object.values(revenueLoading).some(Boolean)}>
            <FaSync className={Object.values(revenueLoading).some(Boolean) ? 'rr-spin' : ''} /> Làm mới
          </button>
          <button className="rr-btn rr-btn--primary" onClick={handleExportExcel} disabled={exporting}>
            <FaDownload /> {exporting ? 'Đang xuất...' : 'Xuất Excel'}
          </button>
        </div>
      </div>

      {/* Date range picker */}
      <div className="rr-toolbar">
        <FaCalendarAlt className="rr-toolbar__icon" />
        <DateRangePicker
          from={dateRange.from}
          to={dateRange.to}
          onChange={setDateRange}
          presets={datePresets}
        />
      </div>

      {/* KPI Cards */}
      <div className="rr-stats-grid">
        <StatCard
          label="Tổng doanh thu"
          value={fmtVND(summary?.current?.revenue || 0)}
          icon={<FaDollarSign size={20} />}
          color="#10B981"
          growth={summary?.growth?.revenue}
        />
        <StatCard
          label="Số đơn hàng"
          value={(summary?.current?.orders || 0).toLocaleString('vi-VN')}
          icon={<FaShoppingCart size={20} />}
          color="#3B82F6"
          growth={summary?.growth?.orders}
        />
        <StatCard
          label="Giá trị đơn TB (AOV)"
          value={fmtVND(summary?.current?.aov || 0)}
          icon={<FaChartLine size={20} />}
          color="#F59E0B"
          growth={summary?.growth?.aov}
        />
        <StatCard
          label="Sản phẩm đã bán"
          value={(summary?.current?.items_sold || 0).toLocaleString('vi-VN')}
          icon={<FaFire size={20} />}
          color="#FF3B30"
          growth={summary?.growth ? ((summary.current.items_sold - summary.previous.items_sold) / Math.max(summary.previous.items_sold, 1) * 100) : null}
        />
      </div>

      {/* Period info */}
      {summary && (
        <div className="rr-period-info">
          <span>
            So sánh với kỳ trước ({formatDateVI(summary.from)} - {formatDateVI(summary.to)}):
          </span>
          <span className="rr-period-info__prev">
            {fmtVND(summary.previous?.revenue || 0)} • {(summary.previous?.orders || 0).toLocaleString('vi-VN')} đơn
          </span>
        </div>
      )}

      {/* Daily chart */}
      <div className="rr-section">
        <div className="rr-section__header">
          <h3>📈 Doanh thu theo ngày</h3>
          {daily?.summary && (
            <div className="rr-section__summary">
              <span>TB/ngày: <b>{fmtVND(daily.summary.avg_per_day)}</b></span>
            </div>
          )}
        </div>
        <div className="rr-chart-wrap" style={{ height: 360 }}>
          {revenueLoading.daily ? (
            <LoadingBlock text="Đang tải dữ liệu theo ngày..." />
          ) : daily?.data?.length > 0 ? (
            <Line data={dailyChartData} options={lineChartOptions} />
          ) : (
            <div className="rr-empty">
              <FaExclamationTriangle size={32} />
              <p>Chưa có dữ liệu trong khoảng thời gian này</p>
            </div>
          )}
        </div>
      </div>

      {/* Monthly + Category row */}
      <div className="rr-grid-2">
        <div className="rr-section">
          <div className="rr-section__header">
            <h3>📊 Doanh thu theo tháng</h3>
            <select
              className="rr-select"
              value={selectedYear}
              onChange={e => setSelectedYear(Number(e.target.value))}
            >
              {[today.getFullYear(), today.getFullYear() - 1, today.getFullYear() - 2].map(y => (
                <option key={y} value={y}>Năm {y}</option>
              ))}
            </select>
          </div>
          <div className="rr-chart-wrap" style={{ height: 320 }}>
            {revenueLoading.monthly ? (
              <LoadingBlock text="Đang tải..." />
            ) : monthly?.data?.length > 0 ? (
              <Bar data={monthlyChartData} options={monthlyChartOptions} />
            ) : (
              <div className="rr-empty">Chưa có dữ liệu</div>
            )}
          </div>
          {monthly?.summary?.best_month && monthly.summary.best_month.revenue > 0 && (
            <p className="rr-best-month">
              🏆 Tháng cao nhất: <b>{monthly.summary.best_month.name}</b> với <b>{fmtVND(monthly.summary.best_month.revenue)}</b>
            </p>
          )}
        </div>

        <div className="rr-section">
          <div className="rr-section__header">
            <h3>🥧 Doanh thu theo danh mục</h3>
          </div>
          <div className="rr-chart-wrap" style={{ height: 320 }}>
            {revenueLoading.byCategory ? (
              <LoadingBlock text="Đang tải..." />
            ) : byCategory?.data?.length > 0 ? (
              <Doughnut data={categoryChartData} options={doughnutOptions} />
            ) : (
              <div className="rr-empty">Chưa có dữ liệu</div>
            )}
          </div>
          {byCategory?.data?.length > 0 && (
            <div className="rr-category-table">
              <table>
                <thead>
                  <tr>
                    <th>Danh mục</th>
                    <th>Doanh thu</th>
                    <th>%</th>
                  </tr>
                </thead>
                <tbody>
                  {byCategory.data.slice(0, 5).map(c => (
                    <tr key={c.category}>
                      <td>{c.category}</td>
                      <td>{fmtVND(c.revenue)}</td>
                      <td>
                        <div className="rr-progress">
                          <div className="rr-progress__bar" style={{ width: `${c.percentage}%` }} />
                          <span>{c.percentage.toFixed(1)}%</span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Heatmap */}
      <div className="rr-section">
        <div className="rr-section__header">
          <h3>🔥 Heatmap đơn hàng theo Thứ × Giờ</h3>
          <div className="rr-heatmap-controls">
            <label>
              Khoảng:
              <select
                className="rr-select"
                value={heatmapDays}
                onChange={e => setHeatmapDays(Number(e.target.value))}
              >
                <option value={7}>7 ngày</option>
                <option value={30}>30 ngày</option>
                <option value={90}>90 ngày</option>
              </select>
            </label>
            <div className="rr-heatmap-legend">
              <span>Ít</span>
              <span style={{ background: '#1A1A1A' }}></span>
              <span style={{ background: '#3B82F6' }}></span>
              <span style={{ background: '#10B981' }}></span>
              <span style={{ background: '#F59E0B' }}></span>
              <span style={{ background: '#FF3B30' }}></span>
              <span>Nhiều</span>
            </div>
          </div>
        </div>

        {revenueLoading.heatmap ? (
          <LoadingBlock text="Đang tải heatmap..." />
        ) : heatmapData?.matrix ? (
          <div className="rr-heatmap">
            <div className="rr-heatmap__grid">
              <div className="rr-heatmap__corner">
                <span>Giờ \ Thứ</span>
              </div>
              {heatmapData.matrix.map(row => (
                <div key={row.weekday} className="rr-heatmap__col-label">
                  {row.weekday_name}
                </div>
              ))}
              {Array.from({ length: 24 }, (_, h) => (
                <React.Fragment key={h}>
                  <div className="rr-heatmap__row-label">
                    {h.toString().padStart(2, '0')}h
                  </div>
                  {heatmapData.matrix.map(row => {
                    const cell = row.hours[h];
                    return (
                      <div
                        key={`${row.weekday}-${h}`}
                        className="rr-heatmap__cell"
                        style={{ background: getHeatColor(cell.orders) }}
                        title={`${row.weekday_name} ${h}h: ${cell.orders} đơn - ${fmtVND(cell.revenue)}`}
                      >
                        {cell.orders > 0 && <span>{cell.orders}</span>}
                      </div>
                    );
                  })}
                </React.Fragment>
              ))}
            </div>
            {heatmapData?.summary && (
              <p className="rr-heatmap__summary">
                Tổng: <b>{heatmapData.summary.total_orders}</b> đơn • <b>{fmtVND(heatmapData.summary.total_revenue)}</b> doanh thu trong {heatmapData.days} ngày qua
              </p>
            )}
          </div>
        ) : (
          <div className="rr-empty">Chưa có dữ liệu heatmap</div>
        )}
      </div>
    </div>
  );
};

export default RevenueReport;
