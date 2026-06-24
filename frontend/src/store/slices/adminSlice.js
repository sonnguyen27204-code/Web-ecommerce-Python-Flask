import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { analyticsService, couponService, reviewService } from '../../services/api';

// Analytics
export const fetchDashboard = createAsyncThunk('admin/fetchDashboard', async (_, { rejectWithValue }) => {
  try {
    const res = await analyticsService.getDashboard();
    return res.data;
  } catch (e) {
    return rejectWithValue(e.response?.data?.error || 'Lỗi tải dashboard');
  }
});

export const fetchTopProducts = createAsyncThunk('admin/fetchTopProducts', async (params, { rejectWithValue }) => {
  try {
    const res = await analyticsService.getTopProducts(params);
    return res.data;
  } catch (e) {
    return rejectWithValue(e.response?.data?.error || 'Lỗi');
  }
});

export const fetchRevenue = createAsyncThunk('admin/fetchRevenue', async (params, { rejectWithValue }) => {
  try {
    const res = await analyticsService.getRevenue(params);
    return res.data;
  } catch (e) {
    return rejectWithValue(e.response?.data?.error || 'Lỗi');
  }
});

export const fetchActivity = createAsyncThunk('admin/fetchActivity', async (_, { rejectWithValue }) => {
  try {
    const res = await analyticsService.getActivity({ limit: 20 });
    return res.data;
  } catch (e) {
    return rejectWithValue(e.response?.data?.error || 'Lỗi');
  }
});

// Revenue Report (Báo cáo doanh thu)
export const fetchRevenueSummary = createAsyncThunk('admin/fetchRevenueSummary', async (params, { rejectWithValue }) => {
  try {
    const res = await analyticsService.getRevenueSummary(params);
    return res.data;
  } catch (e) {
    return rejectWithValue(e.response?.data?.error || 'Lỗi tải tổng quan doanh thu');
  }
});

export const fetchRevenueDaily = createAsyncThunk('admin/fetchRevenueDaily', async (params, { rejectWithValue }) => {
  try {
    const res = await analyticsService.getRevenueDaily(params);
    return res.data;
  } catch (e) {
    return rejectWithValue(e.response?.data?.error || 'Lỗi tải doanh thu theo ngày');
  }
});

export const fetchRevenueMonthly = createAsyncThunk('admin/fetchRevenueMonthly', async (params, { rejectWithValue }) => {
  try {
    const res = await analyticsService.getRevenueMonthly(params);
    return res.data;
  } catch (e) {
    return rejectWithValue(e.response?.data?.error || 'Lỗi tải doanh thu theo tháng');
  }
});

export const fetchRevenueByCategory = createAsyncThunk('admin/fetchRevenueByCategory', async (params, { rejectWithValue }) => {
  try {
    const res = await analyticsService.getRevenueByCategory(params);
    return res.data;
  } catch (e) {
    return rejectWithValue(e.response?.data?.error || 'Lỗi tải doanh thu theo danh mục');
  }
});

export const fetchRevenueHeatmap = createAsyncThunk('admin/fetchRevenueHeatmap', async (params, { rejectWithValue }) => {
  try {
    const res = await analyticsService.getRevenueHeatmap(params);
    return res.data;
  } catch (e) {
    return rejectWithValue(e.response?.data?.error || 'Lỗi tải heatmap');
  }
});

// Coupons
export const fetchCoupons = createAsyncThunk('admin/fetchCoupons', async (params, { rejectWithValue }) => {
  try {
    const res = await couponService.getAll(params);
    return res.data;
  } catch (e) {
    return rejectWithValue(e.response?.data?.error || 'Lỗi');
  }
});

export const createCoupon = createAsyncThunk('admin/createCoupon', async (data, { rejectWithValue }) => {
  try {
    const res = await couponService.create(data);
    return res.data;
  } catch (e) {
    return rejectWithValue(e.response?.data?.error || 'Lỗi tạo coupon');
  }
});

export const updateCoupon = createAsyncThunk('admin/updateCoupon', async ({ id, data }, { rejectWithValue }) => {
  try {
    const res = await couponService.update(id, data);
    return res.data;
  } catch (e) {
    return rejectWithValue(e.response?.data?.error || 'Lỗi cập nhật');
  }
});

export const deleteCoupon = createAsyncThunk('admin/deleteCoupon', async (id, { rejectWithValue }) => {
  try {
    const res = await couponService.delete(id);
    return { id, ...res.data };
  } catch (e) {
    return rejectWithValue(e.response?.data?.error || 'Lỗi xóa');
  }
});

export const toggleCoupon = createAsyncThunk('admin/toggleCoupon', async (id, { rejectWithValue }) => {
  try {
    const res = await couponService.toggle(id);
    return { id, ...res.data };
  } catch (e) {
    return rejectWithValue(e.response?.data?.error || 'Lỗi');
  }
});

// Reviews
export const fetchReviews = createAsyncThunk('admin/fetchReviews', async (params, { rejectWithValue }) => {
  try {
    const res = await reviewService.getAllAdmin(params);
    return res.data;
  } catch (e) {
    return rejectWithValue(e.response?.data?.error || 'Lỗi');
  }
});

export const approveReview = createAsyncThunk('admin/approveReview', async (id, { rejectWithValue }) => {
  try {
    const res = await reviewService.approve(id);
    return { id, ...res.data };
  } catch (e) {
    return rejectWithValue(e.response?.data?.error || 'Lỗi');
  }
});

export const rejectReview = createAsyncThunk('admin/rejectReview', async (id, { rejectWithValue }) => {
  try {
    const res = await reviewService.reject(id);
    return { id, ...res.data };
  } catch (e) {
    return rejectWithValue(e.response?.data?.error || 'Lỗi');
  }
});

export const deleteReviewAdmin = createAsyncThunk('admin/deleteReviewAdmin', async (id, { rejectWithValue }) => {
  try {
    const res = await reviewService.adminDelete(id);
    return { id, ...res.data };
  } catch (e) {
    return rejectWithValue(e.response?.data?.error || 'Lỗi xóa');
  }
});

const adminSlice = createSlice({
  name: 'admin',
  initialState: {
    dashboard: null,
    topProducts: [],
    revenue: null,
    activities: [],
    coupons: { list: [], total: 0, page: 1, pages: 0 },
    reviews: { list: [], total: 0, page: 1, pages: 0 },

    // Revenue Report state
    revenueReport: {
      summary: null,
      daily: null,
      monthly: null,
      byCategory: null,
      heatmap: null
    },
    revenueLoading: {},

    loading: {},
    error: {},
    success: {}
  },
  reducers: {
    clearAdminError: (state, action) => {
      delete state.error[action.payload];
    },
    clearAdminSuccess: (state, action) => {
      delete state.success[action.payload];
    }
  },
  extraReducers: (builder) => {
    // Dashboard
    builder.addCase(fetchDashboard.fulfilled, (state, action) => {
      state.dashboard = action.payload;
    });
    builder.addCase(fetchTopProducts.fulfilled, (state, action) => {
      state.topProducts = action.payload.top_products || [];
    });
    builder.addCase(fetchRevenue.fulfilled, (state, action) => {
      state.revenue = action.payload;
    });
    builder.addCase(fetchActivity.fulfilled, (state, action) => {
      state.activities = action.payload.activities || [];
    });

    // Revenue Report
    builder.addCase(fetchRevenueSummary.pending, (state) => { state.revenueLoading.summary = true; });
    builder.addCase(fetchRevenueSummary.fulfilled, (state, action) => {
      state.revenueLoading.summary = false;
      state.revenueReport.summary = action.payload;
    });
    builder.addCase(fetchRevenueSummary.rejected, (state, action) => {
      state.revenueLoading.summary = false;
      state.error.revenueSummary = action.payload;
    });

    builder.addCase(fetchRevenueDaily.pending, (state) => { state.revenueLoading.daily = true; });
    builder.addCase(fetchRevenueDaily.fulfilled, (state, action) => {
      state.revenueLoading.daily = false;
      state.revenueReport.daily = action.payload;
    });
    builder.addCase(fetchRevenueDaily.rejected, (state, action) => {
      state.revenueLoading.daily = false;
      state.error.revenueDaily = action.payload;
    });

    builder.addCase(fetchRevenueMonthly.pending, (state) => { state.revenueLoading.monthly = true; });
    builder.addCase(fetchRevenueMonthly.fulfilled, (state, action) => {
      state.revenueLoading.monthly = false;
      state.revenueReport.monthly = action.payload;
    });
    builder.addCase(fetchRevenueMonthly.rejected, (state, action) => {
      state.revenueLoading.monthly = false;
      state.error.revenueMonthly = action.payload;
    });

    builder.addCase(fetchRevenueByCategory.pending, (state) => { state.revenueLoading.byCategory = true; });
    builder.addCase(fetchRevenueByCategory.fulfilled, (state, action) => {
      state.revenueLoading.byCategory = false;
      state.revenueReport.byCategory = action.payload;
    });
    builder.addCase(fetchRevenueByCategory.rejected, (state, action) => {
      state.revenueLoading.byCategory = false;
      state.error.revenueByCategory = action.payload;
    });

    builder.addCase(fetchRevenueHeatmap.pending, (state) => { state.revenueLoading.heatmap = true; });
    builder.addCase(fetchRevenueHeatmap.fulfilled, (state, action) => {
      state.revenueLoading.heatmap = false;
      state.revenueReport.heatmap = action.payload;
    });
    builder.addCase(fetchRevenueHeatmap.rejected, (state, action) => {
      state.revenueLoading.heatmap = false;
      state.error.revenueHeatmap = action.payload;
    });

    // Coupons
    builder.addCase(fetchCoupons.pending, (state) => { state.loading.coupons = true; })
    builder.addCase(fetchCoupons.fulfilled, (state, action) => {
      state.loading.coupons = false;
      state.coupons.list = action.payload.coupons || [];
      state.coupons.total = action.payload.total || 0;
      state.coupons.page = action.payload.page || 1;
      state.coupons.pages = action.payload.pages || 0;
    });
    builder.addCase(fetchCoupons.rejected, (state, action) => {
      state.loading.coupons = false;
      state.error.coupons = action.payload;
    });
    builder.addCase(createCoupon.fulfilled, (state, action) => {
      state.coupons.list.unshift(action.payload.coupon);
      state.success.coupon = action.payload.message;
    });
    builder.addCase(createCoupon.rejected, (state, action) => {
      state.error.coupon = action.payload;
    });
    builder.addCase(toggleCoupon.fulfilled, (state, action) => {
      const idx = state.coupons.list.findIndex(c => c._id === action.payload.id);
      if (idx !== -1) state.coupons.list[idx].is_active = action.payload.is_active;
      state.success.coupon = action.payload.message;
    });
    builder.addCase(deleteCoupon.fulfilled, (state, action) => {
      state.coupons.list = state.coupons.list.filter(c => c._id !== action.payload.id);
    });

    // Reviews
    builder.addCase(fetchReviews.pending, (state) => { state.loading.reviews = true; })
    builder.addCase(fetchReviews.fulfilled, (state, action) => {
      state.loading.reviews = false;
      state.reviews.list = action.payload.reviews || [];
      state.reviews.total = action.payload.total || 0;
      state.reviews.page = action.payload.page || 1;
      state.reviews.pages = action.payload.pages || 0;
    });
    builder.addCase(fetchReviews.rejected, (state, action) => {
      state.loading.reviews = false;
      state.error.reviews = action.payload;
    });
    builder.addCase(approveReview.fulfilled, (state, action) => {
      const idx = state.reviews.list.findIndex(r => r._id === action.payload.id);
      if (idx !== -1) state.reviews.list[idx].is_approved = true;
    });
    builder.addCase(rejectReview.fulfilled, (state, action) => {
      const idx = state.reviews.list.findIndex(r => r._id === action.payload.id);
      if (idx !== -1) state.reviews.list[idx].is_approved = false;
    });
    builder.addCase(deleteReviewAdmin.fulfilled, (state, action) => {
      state.reviews.list = state.reviews.list.filter(r => r._id !== action.payload.id);
    });
  }
});

export const { clearAdminError, clearAdminSuccess } = adminSlice.actions;
export default adminSlice.reducer;
