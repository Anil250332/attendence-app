import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import API from '../../api/axios';

export const fetchDailyReports = createAsyncThunk('dailyReports/fetchAll', async (params, { rejectWithValue }) => {
  try {
    const response = await API.get('/daily-reports/admin', { params });
    return response.data;
  } catch (error) {
    return rejectWithValue(error.response?.data?.message || 'Failed to fetch daily reports');
  }
});

export const fetchDailyReportDetails = createAsyncThunk('dailyReports/fetchOne', async (id, { rejectWithValue }) => {
  try {
    const response = await API.get(`/daily-reports/admin/${id}`);
    return response.data.data;
  } catch (error) {
    return rejectWithValue(error.response?.data?.message || 'Failed to fetch daily report');
  }
});

const dailyReportSlice = createSlice({
  name: 'dailyReports',
  initialState: {
    reports: [],
    selectedReport: null,
    pagination: null,
    loading: false,
    error: null,
  },
  reducers: {
    clearDailyReportDetails: (state) => {
      state.selectedReport = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchDailyReports.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchDailyReports.fulfilled, (state, action) => {
        state.loading = false;
        state.reports = action.payload.data || [];
        state.pagination = action.payload.pagination || null;
      })
      .addCase(fetchDailyReports.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(fetchDailyReportDetails.fulfilled, (state, action) => {
        state.selectedReport = action.payload;
      });
  },
});

export const { clearDailyReportDetails } = dailyReportSlice.actions;
export default dailyReportSlice.reducer;
