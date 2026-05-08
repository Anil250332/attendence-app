import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import API from '../../api/axios';

export const fetchAttendance = createAsyncThunk('attendance/fetchAll', async (params, { rejectWithValue }) => {
  try {
    const response = await API.get('/attendance', { params });
    return response.data; // Now contains data, pagination, stats
  } catch (error) {
    return rejectWithValue(error.response?.data?.message || 'Failed to fetch attendance');
  }
});

export const addManualAttendance = createAsyncThunk('attendance/addManual', async (data, { rejectWithValue, dispatch }) => {
  try {
    const response = await API.post('/attendance/manual', data);
    dispatch(fetchAttendance({ date: data.date }));
    return response.data.data;
  } catch (error) {
    return rejectWithValue(error.response?.data?.message || 'Failed to add manual attendance');
  }
});

export const addBulkManualAttendance = createAsyncThunk('attendance/addBulkManual', async (data, { rejectWithValue, dispatch }) => {
  try {
    const response = await API.post('/attendance/manual-bulk', data);
    dispatch(fetchAttendance({ date: data.date }));
    return response.data;
  } catch (error) {
    return rejectWithValue(error.response?.data?.message || 'Failed to add bulk attendance');
  }
});

export const updateAttendance = createAsyncThunk('attendance/update', async ({ id, data }, { rejectWithValue, dispatch }) => {
  try {
    const response = await API.patch(`/attendance/${id}`, data);
    dispatch(fetchAttendance());
    return response.data.data;
  } catch (error) {
    return rejectWithValue(error.response?.data?.message || 'Failed to update attendance');
  }
});

export const markAttendance = createAsyncThunk('attendance/mark', async (data, { rejectWithValue, dispatch }) => {
  try {
    const response = await API.post('/attendance/mark', data);
    dispatch(fetchAttendance());
    return response.data.data;
  } catch (error) {
    return rejectWithValue(error.response?.data?.message || 'Failed to mark attendance');
  }
});

const attendanceSlice = createSlice({
  name: 'attendance',
  initialState: {
    list: [],
    pagination: {
      total: 0,
      page: 1,
      limit: 10,
      totalPages: 1
    },
    stats: {
      Present: 0,
      Absent: 0,
      Late: 0,
      WFH: 0,
      HalfDay: 0,
      Leave: 0
    },
    loading: false,
    error: null,
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchAttendance.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchAttendance.fulfilled, (state, action) => {
        state.loading = false;
        state.list = action.payload.data || [];
        state.pagination = action.payload.pagination || state.pagination;
        state.stats = action.payload.stats || state.stats;
      })
      .addCase(fetchAttendance.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export default attendanceSlice.reducer;
