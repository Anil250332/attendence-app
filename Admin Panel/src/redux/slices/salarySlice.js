import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import API from '../../api/axios';

export const fetchSalaries = createAsyncThunk('salaries/fetchAll', async (params, { rejectWithValue }) => {
  try {
    const response = await API.get('/salary', { params });
    return response.data.data;
  } catch (error) {
    return rejectWithValue(error.response?.data?.message || 'Failed to fetch salaries');
  }
});

export const processSalary = createAsyncThunk('salaries/process', async (data, { rejectWithValue, dispatch }) => {
  try {
    const response = await API.post('/salary/calculate', data);
    dispatch(fetchSalaries({ month: data.month, year: data.year }));
    return response.data.data;
  } catch (error) {
    return rejectWithValue(error.response?.data?.message || 'Failed to process salary');
  }
});

export const updateSalaryStatus = createAsyncThunk('salaries/updateStatus', async (data, { rejectWithValue }) => {
  try {
    const response = await API.patch('/salary/update-status', data);
    return response.data.data;
  } catch (error) {
    return rejectWithValue(error.response?.data?.message || 'Failed to update salary status');
  }
});

const salarySlice = createSlice({
  name: 'salaries',
  initialState: {
    list: [],
    loading: false,
    error: null,
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchSalaries.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchSalaries.fulfilled, (state, action) => {
        state.loading = false;
        state.list = action.payload || [];
      })
      .addCase(fetchSalaries.rejected, (state, action) => {
        state.loading = false;
        state.list = [];
        state.error = action.payload;
      })
      .addCase(updateSalaryStatus.fulfilled, (state, action) => {
        const updated = action.payload;
        const index = state.list.findIndex(s => s.id === updated.id);
        if (index !== -1) {
          state.list[index] = { ...state.list[index], ...updated };
        }
      });
  },
});

export default salarySlice.reducer;
