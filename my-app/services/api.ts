import axios from 'axios';
import { router } from 'expo-router';
import { API_BASE_URL, API_TIMEOUT } from '../constants/api';
import * as storage from '../utils/storage';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: API_TIMEOUT,
});

// Request interceptor for adding the bearer token
api.interceptors.request.use(
  async (config) => {
    const token = await storage.getItem('userToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for handling common errors
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response && error.response.status === 401) {
      // Handle unauthorized (e.g., token expired)
      await storage.removeItem('userToken');
      await storage.removeItem('userData');
      router.replace('/login');
    }
    return Promise.reject(error);
  }
);

export default api;
