import axios from 'axios';

import { API_URL } from '../config/env';

const API = axios.create({
  baseURL: API_URL,
});

API.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

API.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;

    // If token is expired/invalid, force logout and go to login.
    if (status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('admin');

      // Avoid redirect loops if we're already on login.
      if (window.location.pathname !== '/login') {
        window.location.assign('/login');
      }
    }

    return Promise.reject(error);
  }
);

export default API;
