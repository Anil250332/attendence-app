import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import * as storage from '../../utils/storage';
import { apiService } from '../../services/apiService';

interface AuthState {
  token: string | null;
  user: any | null;
  isLoading: boolean;
  error: string | null;
}

const initialState: AuthState = {
  token: null,
  user: null,
  isLoading: true, // Start with loading true while we check storage
  error: null,
};

export const login = createAsyncThunk(
  'auth/login',
  async (credentials: any, { rejectWithValue }) => {
    try {
      const response = await apiService.login(credentials);
      const { token, user } = response.data.data; // Response is wrapped in { success, data: { token, user } }
      await storage.setItem('userToken', token);
      await storage.setItem('userData', JSON.stringify(user));
      return { token, user };
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.message || 'Login failed');
    }
  }
);


export const logout = createAsyncThunk('auth/logout', async () => {
  try {
    // We can use the api instance directly from apiService if needed, 
    // or add a logout method to apiService.
    const api = require('../../services/apiService').default;
    await api.post('/auth/logout');
  } catch (error) {
    // Ignore errors for logout API to ensure client state is cleared
  } finally {
    await storage.removeItem('userToken');
    await storage.removeItem('userData');
  }
});

export const loadStoredAuth = createAsyncThunk('auth/loadStored', async () => {
  const token = await storage.getItem('userToken');
  const userData = await storage.getItem('userData');
  if (token && userData) {
    try {
      return { token, user: JSON.parse(userData) };
    } catch (e) {
      return null;
    }
  }
  return null;
});

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(login.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(login.fulfilled, (state, action) => {
        state.isLoading = false;
        state.token = action.payload.token;
        state.user = action.payload.user;
      })
      .addCase(login.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })
      .addCase(logout.fulfilled, (state) => {
        state.token = null;
        state.user = null;
      })
      .addCase(loadStoredAuth.fulfilled, (state, action) => {
        state.isLoading = false;
        if (action.payload) {
          state.token = action.payload.token;
          state.user = action.payload.user;
        }
      })
      .addCase(loadStoredAuth.rejected, (state) => {
        state.isLoading = false;
      });
  },
});

export const { clearError } = authSlice.actions;
export default authSlice.reducer;
