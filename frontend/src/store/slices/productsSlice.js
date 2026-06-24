import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../../services/api';
import { products as mockProducts } from '../../mockData';

// Async thunks
export const fetchProducts = createAsyncThunk(
  'products/fetchAll',
  async (category = null, { rejectWithValue }) => {
    try {
      // Khi có backend, thay thế bằng:
      // const response = await api.get('/products', { params: { category } });
      // return response.data;

      // Tạm thời dùng mock data
      await new Promise(resolve => setTimeout(resolve, 300)); // Simulate network delay
      const products = category 
        ? mockProducts.filter(p => p.category === category)
        : mockProducts;
      return products;
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const fetchProductById = createAsyncThunk(
  'products/fetchById',
  async (id, { rejectWithValue }) => {
    try {
      // Khi có backend:
      // const response = await api.get(`/products/${id}`);
      // return response.data;

      await new Promise(resolve => setTimeout(resolve, 200));
      const product = mockProducts.find(p => p.id === parseInt(id));
      if (!product) {
        return rejectWithValue('Product not found');
      }
      return product;
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const searchProducts = createAsyncThunk(
  'products/search',
  async (query, { rejectWithValue }) => {
    try {
      // Khi có backend:
      // const response = await api.get('/products/search', { params: { q: query } });
      // return response.data;

      await new Promise(resolve => setTimeout(resolve, 200));
      const results = mockProducts.filter(p => 
        p.name.toLowerCase().includes(query.toLowerCase()) ||
        p.category.toLowerCase().includes(query.toLowerCase())
      );
      return results;
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

const initialState = {
  items: [],
  selectedProduct: null,
  filteredItems: [],
  isLoading: false,
  isLoadingDetail: false,
  error: null,
  searchQuery: '',
  activeCategory: null,
};

const productsSlice = createSlice({
  name: 'products',
  initialState,
  reducers: {
    setActiveCategory: (state, action) => {
      state.activeCategory = action.payload;
    },
    setSearchQuery: (state, action) => {
      state.searchQuery = action.payload;
    },
    clearSelectedProduct: (state) => {
      state.selectedProduct = null;
    },
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch all products
      .addCase(fetchProducts.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchProducts.fulfilled, (state, action) => {
        state.isLoading = false;
        state.items = action.payload;
        state.filteredItems = action.payload;
      })
      .addCase(fetchProducts.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })
      // Fetch product by ID
      .addCase(fetchProductById.pending, (state) => {
        state.isLoadingDetail = true;
        state.error = null;
      })
      .addCase(fetchProductById.fulfilled, (state, action) => {
        state.isLoadingDetail = false;
        state.selectedProduct = action.payload;
      })
      .addCase(fetchProductById.rejected, (state, action) => {
        state.isLoadingDetail = false;
        state.error = action.payload;
      })
      // Search products
      .addCase(searchProducts.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(searchProducts.fulfilled, (state, action) => {
        state.isLoading = false;
        state.filteredItems = action.payload;
      })
      .addCase(searchProducts.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      });
  },
});

export const { setActiveCategory, setSearchQuery, clearSelectedProduct, clearError } = productsSlice.actions;
export default productsSlice.reducer;
