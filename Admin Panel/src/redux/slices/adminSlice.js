import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import API from '../../api/axios';

export const fetchAdmins = createAsyncThunk('admins/fetchAll', async (params, { rejectWithValue }) => {
  try {
    const response = await API.get('/admins', { params });
    return response.data.data;
  } catch (error) {
    return rejectWithValue(error.response?.data?.message || 'Failed to fetch admins');
  }
});

export const addAdmin = createAsyncThunk('admins/add', async (adminData, { rejectWithValue, dispatch }) => {
  try {
    const response = await API.post('/admins', adminData);
    dispatch(fetchAdmins());
    return response.data.data;
  } catch (error) {
    return rejectWithValue(error.response?.data?.message || 'Failed to add admin');
  }
});

export const updateAdmin = createAsyncThunk('admins/update', async ({ id, data }, { rejectWithValue, dispatch }) => {
  try {
    const response = await API.put(`/admins/${id}`, data);
    dispatch(fetchAdmins());
    return response.data.data;
  } catch (error) {
    return rejectWithValue(error.response?.data?.message || 'Failed to update admin');
  }
});

export const toggleAdminStatus = createAsyncThunk('admins/toggleStatus', async (id, { rejectWithValue, dispatch }) => {
  try {
    const response = await API.patch(`/admins/${id}/toggle-status`, {});
    dispatch(fetchAdmins());
    return response.data.data;
  } catch (error) {
    return rejectWithValue(error.response?.data?.message || 'Failed to change admin status');
  }
});

const adminSlice = createSlice({
  name: 'admins',
  initialState: {
    list: [],
    loading: false,
    error: null,
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchAdmins.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchAdmins.fulfilled, (state, action) => {
        state.loading = false;
        state.list = action.payload;
      })
      .addCase(fetchAdmins.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export default adminSlice.reducer;
