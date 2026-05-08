const trimTrailingSlash = (value) => (value ? value.replace(/\/+$/, '') : value);

export const BACKEND_URL = trimTrailingSlash(
  import.meta.env.VITE_BACKEND_URL || 'http://localhost:5001'
);

// If VITE_API_URL is provided, we respect it (useful for reverse proxies).
export const API_URL = trimTrailingSlash(import.meta.env.VITE_API_URL) || `${BACKEND_URL}/api`;

export const ATTENDANCE_UPLOADS_URL = `${BACKEND_URL}/api/uploads/attendance/`;
