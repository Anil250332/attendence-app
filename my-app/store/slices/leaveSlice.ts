import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { apiService } from '../../services/apiService';

interface LeaveState {
  leaves: any[];
  total: number;
  summary: any | null;
  isLoading: boolean;
  error: string | null;
}

const initialState: LeaveState = {
  leaves: [],
  total: 0,
  summary: null,
  isLoading: false,
  error: null,
};

export const fetchLeaves = createAsyncThunk(
  'leave/fetchLeaves',
  async (params: any, { rejectWithValue }) => {
    try {
      return await apiService.getLeaves(params);
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch leaves');
    }
  }
);

export const createLeaveRequest = createAsyncThunk(
  'leave/createLeave',
  async (leaveData: any, { rejectWithValue }) => {
    try {
      return await apiService.createLeave(leaveData);
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.message || 'Failed to submit leave request');
    }
  }
);

export const fetchLeaveSummary = createAsyncThunk(
  'leave/fetchSummary',
  async (params: any, { rejectWithValue }) => {
    try {
      return await apiService.getLeaveSummary(params);
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch leave summary');
    }
  }
);

export const updateLeaveStatus = createAsyncThunk(
  'leave/updateStatus',
  async ({ id, managerStatus, adminStatus, reason }: { id: string; managerStatus?: string; adminStatus?: string; reason?: string }, { rejectWithValue }) => {
    try {
      return await apiService.updateLeaveStatus(id, { 
        managerStatus, 
        adminStatus, 
        rejectionReason: reason 
      });
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.message || 'Failed to update leave status');
    }
  }
);

const leaveSlice = createSlice({
  name: 'leave',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchLeaves.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchLeaves.fulfilled, (state, action) => {
        state.isLoading = false;
        state.leaves = action.payload.data;
        state.total = action.payload.pagination?.total || action.payload.data?.length || 0;
      })
      .addCase(fetchLeaves.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })
      .addCase(fetchLeaveSummary.pending, (state) => {
        state.error = null;
      })
      .addCase(fetchLeaveSummary.fulfilled, (state, action) => {
        state.summary = action.payload.data;
      })
      .addCase(fetchLeaveSummary.rejected, (state, action) => {
        state.error = action.payload as string;
      })
      .addCase(updateLeaveStatus.fulfilled, (state, action) => {
        const updatedLeave = action.payload.data;
        state.leaves = state.leaves.map(l => l.id === updatedLeave.id ? updatedLeave : l);
      });
  },
});

export default leaveSlice.reducer;
