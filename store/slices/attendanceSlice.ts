import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../../services/api';

interface AttendanceState {
  logs: any[];
  stats: any | null;
  isLoading: boolean;
  error: string | null;
}

const initialState: AttendanceState = {
  logs: [],
  stats: null,
  isLoading: false,
  error: null,
};

export const fetchAttendanceLogs = createAsyncThunk(
  'attendance/fetchLogs',
  async (params: any, { rejectWithValue }) => {
    try {
      const response = await api.get('/attendance', { params });
      return response.data;
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch attendance logs');
    }
  }
);

export const fetchAttendanceStats = createAsyncThunk(
  'attendance/fetchStats',
  async (params: any, { rejectWithValue }) => {
    try {
      const response = await api.get('/attendance/stats', { params });
      return response.data;
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch attendance stats');
    }
  }
);

export const submitManualAttendance = createAsyncThunk(
  'attendance/submitManual',
  async (attendanceData: any, { rejectWithValue }) => {
    try {
      const response = await api.post('/attendance/manual', attendanceData);
      return response.data;
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.message || 'Failed to submit attendance');
    }
  }
);

const attendanceSlice = createSlice({
  name: 'attendance',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchAttendanceLogs.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchAttendanceLogs.fulfilled, (state, action) => {
        state.isLoading = false;
        state.logs = action.payload.data;
      })
      .addCase(fetchAttendanceLogs.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })
      .addCase(fetchAttendanceStats.pending, (state) => {
        state.error = null;
      })
      .addCase(fetchAttendanceStats.fulfilled, (state, action) => {
        state.stats = action.payload.data;
      })
      .addCase(fetchAttendanceStats.rejected, (state, action) => {
        state.error = action.payload as string;
      });
  },
});

export default attendanceSlice.reducer;
