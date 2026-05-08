import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import API from '../../api/axios';

export const fetchLeaves = createAsyncThunk('leaves/fetchAll', async (params, { rejectWithValue }) => {
  try {
    const response = await API.get('/leaves', { params });
    return response.data;
  } catch (error) {
    return rejectWithValue(error.response?.data?.message || 'Failed to fetch leaves');
  }
});

export const updateLeaveStatus = createAsyncThunk('leaves/updateStatus', async ({ id, status, rejectionReason }, { rejectWithValue, dispatch }) => {
  try {
    // Note: backend expects adminStatus for admins
    const response = await API.patch(`/leaves/${id}/status`, { adminStatus: status, rejectionReason });
    dispatch(fetchLeaves({ page: 1, limit: 10 })); // Refresh list
    return response.data.data;
  } catch (error) {
    return rejectWithValue(error.response?.data?.message || 'Failed to update leave status');
  }
});

const leaveSlice = createSlice({
  name: 'leaves',
  initialState: {
    list: [],
    pagination: {
      total: 0,
      page: 1,
      limit: 10,
      totalPages: 0
    },
    loading: false,
    error: null,
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchLeaves.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchLeaves.fulfilled, (state, action) => {
        state.loading = false;
        state.list = action.payload.data;
        state.pagination = action.payload.pagination;
      })
      .addCase(fetchLeaves.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export default leaveSlice.reducer;
