import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { apiService } from '../../services/apiService';

interface AttendanceLog {
  id: number;
  date: string;
  checkIn: string | null;
  checkOut: string | null;
  status: string;
  workHours: string | null;
}

interface AttendanceState {
  logs: AttendanceLog[];
  stats: {
    present: number;
    absent: number;
    leaves: number;
    percentage: number;
  };
  todayLog: AttendanceLog | null;
  isLoading: boolean;
  error: string | null;
}

const initialState: AttendanceState = {
  logs: [],
  stats: {
    present: 0,
    absent: 0,
    leaves: 0,
    percentage: 0
  },
  todayLog: null,
  isLoading: false,
  error: null,
};

export const fetchAttendance = createAsyncThunk(
  'attendance/fetchAll',
  async (limit: number = 30, { rejectWithValue }) => {
    try {
      const response = await apiService.getAttendance(limit);
      if (response.success) {
        return response.data;
      }
      return rejectWithValue(response.message || 'Failed to fetch attendance');
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch attendance');
    }
  }
);

const attendanceSlice = createSlice({
  name: 'attendance',
  initialState,
  reducers: {
    updateTodayAttendance: (state, action: PayloadAction<AttendanceLog>) => {
      const index = state.logs.findIndex(log => log.date === action.payload.date);
      if (index !== -1) {
        state.logs[index] = action.payload;
      } else {
        state.logs.unshift(action.payload);
      }
      state.todayLog = action.payload;
    },
    clearAttendance: (state) => {
      state.logs = [];
      state.stats = initialState.stats;
      state.todayLog = null;
    }
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchAttendance.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchAttendance.fulfilled, (state, action) => {
        state.isLoading = false;
        state.logs = action.payload;
        
        // Calculate stats
        const present = action.payload.filter((l: any) => ['Present', 'Late', 'WFH', 'HalfDay'].includes(l.status)).length;
        const absent = action.payload.filter((l: any) => l.status === 'Absent').length;
        const leavesCount = action.payload.filter((l: any) => l.status === 'Leave').length;
        const percentage = action.payload.length > 0 ? Math.round((present / action.payload.length) * 100) : 0;
        
        state.stats = { present, absent, leaves: leavesCount, percentage };
        
        // Find today's log
        const todayStr = new Date().toLocaleDateString('en-CA');
        state.todayLog = action.payload.find((l: any) => l.date === todayStr) || null;
      })
      .addCase(fetchAttendance.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      });
  },
});

export const { updateTodayAttendance, clearAttendance } = attendanceSlice.actions;
export default attendanceSlice.reducer;
