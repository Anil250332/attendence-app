import axios from 'axios';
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
    if (error.response && error.response.status === 401) {
      await storage.removeItem('userToken');
      await storage.removeItem('userData');
    }
    return Promise.reject(error);
  }
);

// 2. All API Calls Centralized
export const apiService = {
  // Auth
  login: (data: any) => api.post('/auth/login', data),

  // Profile & Attendance
  getProfile: () => api.get('/me/profile').then(res => res.data),
  getAttendance: (limit = 30) => api.get('/me/attendance', { params: { limit } }).then(res => res.data),
  markAttendance: (formData: FormData) => api.post('/me/attendance', formData).then(res => res.data),

  // Leaves
  getLeaves: (params: any) => api.get('/leaves', { params }).then(res => res.data),
  createLeave: (data: any) => api.post('/leaves', data).then(res => res.data),
  getLeaveSummary: (params: any) => api.get('/leaves/summary', { params }).then(res => res.data),
  updateLeaveStatus: (id: string, data: any) => api.patch(`/leaves/${id}/status`, data).then(res => res.data),

  // Salary
  getSalaries: () => api.get('/me/salaries').then(res => res.data),

  // Notifications
  getNotifications: () => api.get('/notifications').then(res => res.data),
  markNotificationAsRead: (id: number) => api.put(`/notifications/${id}/read`).then(res => res.data),
  markAllNotificationsAsRead: () => api.put('/notifications/read-all').then(res => res.data),
};

export default api;
