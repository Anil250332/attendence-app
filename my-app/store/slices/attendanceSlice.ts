import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { Platform } from 'react-native';
import { apiService } from '../../services/apiService';

interface AttendanceLog {
  id: number;
  date: string;
  checkIn: string | null;
  checkOut: string | null;
  check_in?: string | null;
  check_out?: string | null;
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
  async (limit: number = 100, { rejectWithValue }) => {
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

export const fetchAttendanceLogs = createAsyncThunk(
  'attendance/fetchLogs',
  async (params: any, { rejectWithValue }) => {
    try {
      const response = await apiService.getAttendanceLogs(params);
      if (response.success) {
        return response.data;
      }
      return rejectWithValue(response.message || 'Failed to fetch attendance logs');
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch attendance logs');
    }
  }
);

export const submitAttendance = createAsyncThunk(
  'attendance/submit',
  async (payload: { photoUri: string, location: string, type: string }, { dispatch, rejectWithValue }) => {
    try {
      const formData = new FormData();
      formData.append('location', payload.location);
      formData.append('type', payload.type);

      const filename = `attendance-${Date.now()}.jpg`;
      
      if (Platform.OS === 'web') {
        const response = await fetch(payload.photoUri);
        const blob = await response.blob();
        formData.append('photo', blob, filename);
      } else {
        // @ts-ignore
        formData.append('photo', {
          uri: payload.photoUri,
          name: filename,
          type: 'image/jpeg',
        });
      }

      const response = await apiService.markAttendance(formData);
      if (response.success) {
        // Auto-update today's log in store
        dispatch(updateTodayAttendance(response.data));
        return response.data;
      }
      return rejectWithValue(response.message || 'Failed to submit attendance');
    } catch (error: any) {
      console.log('Submission Error Object:', JSON.stringify(error, null, 2));
      const msg = error.response?.data?.message || error.message || 'Network error occurred during submission.';
      return rejectWithValue(msg);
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
        const logsArray = Array.isArray(action.payload) ? action.payload : (action.payload.data || []);
        state.logs = logsArray;
        
        // Calculate stats for current month only
        const now = new Date();
        const currentYear = now.getFullYear();
        const currentMonthIndex = now.getMonth(); // 0-indexed
        const currentMonth = String(currentMonthIndex + 1).padStart(2, '0');
        const thisMonthPrefix = `${currentYear}-${currentMonth}`; // e.g. "2026-06"

        const thisMonthLogs = logsArray.filter((l: any) => {
          if (!l.date) return false;
          const rawDate = String(l.date);
          const logDate = rawDate.split('T')[0].split(' ')[0];
          return logDate.startsWith(thisMonthPrefix);
        });

        const present = thisMonthLogs.filter((l: any) => ['Present', 'Late', 'WFH', 'HalfDay'].includes(l.status)).length;
        const leavesCount = thisMonthLogs.filter((l: any) => l.status === 'Leave').length;

        // Calculate Absent Days (Working days up to yesterday with no attendance/leave/holiday records, plus explicit Absents)
        let absent = 0;
        const todayDate = now.getDate();
        for (let d = 1; d < todayDate; d++) {
          const dayOfWeek = new Date(currentYear, currentMonthIndex, d).getDay();
          if (dayOfWeek === 0) {
            continue; // Skip Sundays (Weekly Off)
          }

          const dateStr = `${currentYear}-${currentMonth}-${String(d).padStart(2, '0')}`;
          
          const dayLog = thisMonthLogs.find((l: any) => {
            if (!l.date) return false;
            const logDate = String(l.date).split('T')[0].split(' ')[0];
            return logDate === dateStr;
          });

          if (!dayLog) {
            // No record for this working day -> Absent
            absent++;
          } else if (dayLog.status === 'Absent') {
            // Explicitly marked as Absent
            absent++;
          }
        }

        const percentage = thisMonthLogs.length > 0 ? Math.round((present / thisMonthLogs.length) * 100) : 0;
        state.stats = { present, absent, leaves: leavesCount, percentage };
        
        // Robust Date Detection
        const todayStr = now.toISOString().split('T')[0];
        const todayLocal = now.toLocaleDateString('en-CA');
        
        const todayLogs = logsArray.filter((l: any) => {
          if (!l.date) return false;
          const rawDate = String(l.date);
          const logDate = rawDate.split('T')[0].split(' ')[0];
          return logDate === todayStr || logDate === todayLocal;
        });

        // Priority: 1. Record with check-in, 2. Any record (Leave/Holiday etc)
        state.todayLog = todayLogs.find((l: any) => l.checkIn || l.check_in) || todayLogs[0] || null;
      })
      .addCase(fetchAttendance.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })
      .addCase(fetchAttendanceLogs.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchAttendanceLogs.fulfilled, (state, action) => {
        state.isLoading = false;
        state.logs = action.payload.data || action.payload;
      })
      .addCase(fetchAttendanceLogs.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })
      .addCase(submitAttendance.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(submitAttendance.fulfilled, (state) => {
        state.isLoading = false;
      })
      .addCase(submitAttendance.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      });
  },
});

export const { updateTodayAttendance, clearAttendance } = attendanceSlice.actions;
export default attendanceSlice.reducer;
