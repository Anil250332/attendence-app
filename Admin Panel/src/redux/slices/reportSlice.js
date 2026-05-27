import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import API from '../../api/axios';

export const fetchReportSummary = createAsyncThunk('reports/fetchSummary', async (params, { rejectWithValue }) => {
  try {
    const response = await API.get('/reports/summary', { params });
    return response.data.data;
  } catch (error) {
    return rejectWithValue(error.response?.data?.message || 'Failed to fetch report summary');
  }
});


const reportSlice = createSlice({
  name: 'reports',
  initialState: {
    summary: {
      attendanceTrends: [],
      leaveDistribution: [],
      salaryHistory: [],
      topLate: [],
      topAbsent: [],
      deptAttendance: [],
      deptSalary: [],
      auditSummary: [],
      pendingWorkStats: []
    },
    loading: false,
    error: null,
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchReportSummary.pending, (state) => {
        state.loading = true;
          state.error = null;
      })
      .addCase(fetchReportSummary.fulfilled, (state, action) => {
        state.loading = false;
        state.summary = action.payload;
      })
      .addCase(fetchReportSummary.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export default reportSlice.reducer;
