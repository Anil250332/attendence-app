import axios from 'axios';
import { router } from 'expo-router';
import { API_BASE_URL, API_TIMEOUT } from '../constants/api';
import * as storage from '../utils/storage';

// 1. Axios Instance Setup
const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: API_TIMEOUT,
});

// Request Interceptor
api.interceptors.request.use(
  async (config) => {
    const token = await storage.getItem('userToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response Interceptor
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    if (error.response && error.response.status === 401 && originalRequest && !originalRequest.url.includes('/auth/login') && !originalRequest.url.includes('/auth/logout')) {
      try {
        // Use dynamic require to avoid circular dependency
        const { store } = require('../store');
        const { logout } = require('../store/slices/authSlice');
        
        // Dispatch logout to clear Redux state
        await store.dispatch(logout());
        
        // Redirect to login
        router.replace('/login');
      } catch (e) {
        console.error('[API] Error during 401 handling:', e);
        // Fallback: just clear storage and redirect
        await storage.removeItem('userToken');
        await storage.removeItem('userData');
        router.replace('/login');
      }
    }
    return Promise.reject(error);
  }
);

// 2. All API Calls Centralized
export const apiService = {
  // Auth
  login: (data: any) => api.post('/auth/login', data),
  forgotPassword: (email: string) => api.post('/auth/forgot-password', { email }).then(res => res.data),
  resetPassword: (data: any) => api.post('/auth/reset-password', data).then(res => res.data),

  // Profile & Attendance
  getProfile: () => api.get('/me/profile').then(res => res.data),
  getAttendance: (limit = 30) => api.get('/me/attendance', { params: { limit } }).then(res => res.data),
  getAttendanceLogs: (params: any) => api.get('/attendance', { params }).then(res => res.data),
  markAttendance: async (formData: any) => {
    const response = await api.post('/me/attendance', formData, {
      timeout: 60000,
    });
    return response.data;
  },

  // Daily Reports
  getTodayReportStatus: () => api.get('/daily-reports/me/today').then(res => res.data),
  getMyDailyReports: (params: any = {}) => api.get('/daily-reports/me', { params }).then(res => res.data),
  submitTodayReport: (data: any) => api.post('/daily-reports/me/today', data).then(res => res.data),
  getManagerDailyReports: (params: any = {}) => api.get('/daily-reports/manager', { params }).then(res => res.data),
  getManagerTodayReports: () => api.get('/daily-reports/manager/today').then(res => res.data),
  getManagerDailyReport: (id: string | number) => api.get(`/daily-reports/manager/${id}`).then(res => res.data),
  enableTodayReport: (data: any) => api.post('/daily-reports/manager/enable', data).then(res => res.data),

  // Leaves
  getLeaves: (params: any) => api.get('/leaves', { params }).then(res => res.data),
  createLeave: (data: any) => api.post('/leaves', data).then(res => res.data),
  getMyLeaves: () => api.get('/me/leaves').then(res => res.data),
  applyLeave: (data: any) => api.post('/me/leaves', data).then(res => res.data),
  getLeaveSummary: (params: any) => api.get('/leaves/summary', { params }).then(res => res.data),
  updateLeaveStatus: (id: string, data: any) => api.patch(`/leaves/${id}/status`, data).then(res => res.data),

  // Salary
  getSalaries: () => api.get('/me/salaries').then(res => res.data),

  // Notifications
  getNotifications: () => api.get('/notifications', { params: { all: 'true' } }).then(res => res.data),
  markNotificationAsRead: (id: number) => api.put(`/notifications/${id}/read`).then(res => res.data),
  markAllNotificationsAsRead: () => api.put('/notifications/read-all').then(res => res.data),
  registerPushToken: (token: string) => api.post('/me/push-token', { token }).then(res => res.data),
};

export default api;
