import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import API from '../../api/axios';

export const login = createAsyncThunk('auth/login', async (credentials, { rejectWithValue }) => {
  try {
    const response = await API.post('/auth/login', { ...credentials, system: 'admin' });
    if (response.data.success) {
      const { token, user, admin } = response.data.data;
      const adminData = admin || user;
      localStorage.setItem('token', token);
      localStorage.setItem('admin', JSON.stringify(adminData));
      return response.data.data;
    } else {
      return rejectWithValue(response.data.message);
    }
  } catch (error) {
    return rejectWithValue(error.response?.data?.message || 'Login failed');
  }
});

export const logout = createAsyncThunk('auth/logout', async (_, { rejectWithValue }) => {
  try {
    await API.post('/auth/logout');
    localStorage.removeItem('token');
    localStorage.removeItem('admin');
    return null;
  } catch (error) {
    // Even if logout API fails (e.g. token expired), we should still clear local storage
    localStorage.removeItem('token');
    localStorage.removeItem('admin');
    return null;
  }
});

const authSlice = createSlice({
  name: 'auth',
  initialState: {
    admin: (() => {
      try {
        const item = localStorage.getItem('admin');
        return item && item !== 'undefined' ? JSON.parse(item) : null;
      } catch (e) {
        return null;
      }
    })(),
    token: localStorage.getItem('token') || null,
    loading: false,
    error: null,
  },
  reducers: {
    // Reducer can still clear state immediately if needed, 
    // but we'll primarily use the thunk
    clearAuth: (state) => {
      state.admin = null;
      state.token = null;
      localStorage.removeItem('token');
      localStorage.removeItem('admin');
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(login.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(login.fulfilled, (state, action) => {
        state.loading = false;
        state.admin = action.payload.admin || action.payload.user;
        state.token = action.payload.token;
      })
      .addCase(login.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(logout.fulfilled, (state) => {
        state.admin = null;
        state.token = null;
      });
  },
});

export const { clearAuth } = authSlice.actions;
export default authSlice.reducer;
