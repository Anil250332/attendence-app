import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import API from '../../api/axios';

export const fetchEmployees = createAsyncThunk('employees/fetchAll', async (params, { rejectWithValue }) => {
  try {
    const response = await API.get('/employees', { params });
    return response.data; // Return full object with pagination info
  } catch (error) {
    return rejectWithValue(error.response?.data?.message || 'Failed to fetch employees');
  }
});

export const addEmployee = createAsyncThunk('employees/add', async (employeeData, { rejectWithValue, dispatch }) => {
  try {
    const response = await API.post('/employees', employeeData);
    dispatch(fetchEmployees({ page: 1, limit: 10 }));
    return response.data.data;
  } catch (error) {
    return rejectWithValue(error.response?.data?.message || 'Failed to add employee');
  }
});

export const updateEmployee = createAsyncThunk('employees/update', async ({ id, data }, { rejectWithValue, dispatch }) => {
  try {
    const response = await API.put(`/employees/${id}`, data);
    dispatch(fetchEmployees({ page: 1, limit: 10 }));
    return response.data.data;
  } catch (error) {
    return rejectWithValue(error.response?.data?.message || 'Failed to update employee');
  }
});

export const toggleEmployeeStatus = createAsyncThunk('employees/toggleStatus', async (id, { rejectWithValue, dispatch }) => {
  try {
    const response = await API.patch(`/employees/${id}/toggle-status`);
    dispatch(fetchEmployees({ page: 1, limit: 10 })); // Refresh the list
    return response.data.data;
  } catch (error) {
    return rejectWithValue(error.response?.data?.message || 'Failed to change employee status');
  }
});

export const deleteEmployee = createAsyncThunk('employees/delete', async (id, { rejectWithValue, dispatch }) => {
  try {
    await API.delete(`/employees/${id}`);
    dispatch(fetchEmployees({ page: 1, limit: 10 }));
    return id;
  } catch (error) {
    return rejectWithValue(error.response?.data?.message || 'Failed to delete employee');
  }
});

const employeeSlice = createSlice({
  name: 'employees',
  initialState: {
    list: [],
    total: 0,
    page: 1,
    limit: 10,
    loading: false,
    error: null,
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchEmployees.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchEmployees.fulfilled, (state, action) => {
        state.loading = false;
        state.list = action.payload.data;
        state.total = action.payload.total || 0;
        state.page = action.payload.page || 1;
        state.limit = action.payload.limit || 10;
      })
      .addCase(fetchEmployees.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export default employeeSlice.reducer;
