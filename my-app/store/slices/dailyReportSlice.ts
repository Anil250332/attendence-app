import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { apiService } from '../../services/apiService';

interface DailyReportState {
  todayStatus: any | null;
  myReports: any[];
  managerReports: any[];
  managerToday: any | null;
  selectedReport: any | null;
  pagination: any | null;
  isLoading: boolean;
  error: string | null;
}

const initialState: DailyReportState = {
  todayStatus: null,
  myReports: [],
  managerReports: [],
  managerToday: null,
  selectedReport: null,
  pagination: null,
  isLoading: false,
  error: null,
};

export const fetchTodayReportStatus = createAsyncThunk(
  'dailyReports/fetchTodayStatus',
  async (_, { rejectWithValue }) => {
    try {
      const response = await apiService.getTodayReportStatus();
      return response.data;
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch today report status');
    }
  }
);

export const fetchMyDailyReports = createAsyncThunk(
  'dailyReports/fetchMine',
  async (params: any = {}, { rejectWithValue }) => {
    try {
      return await apiService.getMyDailyReports(params);
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch daily reports');
    }
  }
);

export const submitTodayDailyReport = createAsyncThunk(
  'dailyReports/submitToday',
  async (payload: any, { rejectWithValue }) => {
    try {
      const response = await apiService.submitTodayReport(payload);
      return response.data;
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.message || 'Failed to submit daily report');
    }
  }
);

export const fetchManagerDailyReports = createAsyncThunk(
  'dailyReports/fetchManager',
  async (params: any = {}, { rejectWithValue }) => {
    try {
      return await apiService.getManagerDailyReports(params);
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch team daily reports');
    }
  }
);

export const fetchManagerTodayReports = createAsyncThunk(
  'dailyReports/fetchManagerToday',
  async (_, { rejectWithValue }) => {
    try {
      const response = await apiService.getManagerTodayReports();
      return response.data;
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch today team reports');
    }
  }
);

export const fetchManagerDailyReport = createAsyncThunk(
  'dailyReports/fetchManagerOne',
  async (id: string | number, { rejectWithValue }) => {
    try {
      const response = await apiService.getManagerDailyReport(id);
      return response.data;
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch daily report');
    }
  }
);

export const enableEmployeeTodayReport = createAsyncThunk(
  'dailyReports/enableToday',
  async (payload: any, { rejectWithValue }) => {
    try {
      const response = await apiService.enableTodayReport(payload);
      return response.data;
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.message || 'Failed to enable daily report');
    }
  }
);

const dailyReportSlice = createSlice({
  name: 'dailyReports',
  initialState,
  reducers: {
    clearSelectedReport: (state) => {
      state.selectedReport = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchTodayReportStatus.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchTodayReportStatus.fulfilled, (state, action) => {
        state.isLoading = false;
        state.todayStatus = action.payload;
      })
      .addCase(fetchTodayReportStatus.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })
      .addCase(fetchMyDailyReports.fulfilled, (state, action) => {
        state.myReports = action.payload.data || [];
        state.pagination = action.payload.pagination || null;
      })
      .addCase(submitTodayDailyReport.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(submitTodayDailyReport.fulfilled, (state, action) => {
        state.isLoading = false;
        state.todayStatus = {
          ...(state.todayStatus || {}),
          hasReport: true,
          report: action.payload,
        };
      })
      .addCase(submitTodayDailyReport.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })
      .addCase(fetchManagerDailyReports.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchManagerDailyReports.fulfilled, (state, action) => {
        state.isLoading = false;
        state.managerReports = action.payload.data || [];
        state.pagination = action.payload.pagination || null;
      })
      .addCase(fetchManagerDailyReports.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })
      .addCase(fetchManagerTodayReports.fulfilled, (state, action) => {
        state.managerToday = action.payload;
      })
      .addCase(fetchManagerDailyReport.fulfilled, (state, action) => {
        state.selectedReport = action.payload;
      });
  },
});

export const { clearSelectedReport } = dailyReportSlice.actions;
export default dailyReportSlice.reducer;
