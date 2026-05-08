import api from './api';

export const getProfile = async () => {
  const response = await api.get('/me/profile');
  return response.data;
};

export const getAttendance = async (limit = 30) => {
  const response = await api.get('/me/attendance', { params: { limit } });
  return response.data;
};

export const markAttendance = async (formData: FormData) => {
  const response = await api.post('/me/attendance', formData);
  return response.data;
};

export const getLeaves = async () => {
  const response = await api.get('/me/leaves');
  return response.data;
};

export const applyLeave = async (data: { type: string; startDate: string; endDate: string; reason: string }) => {
  const response = await api.post('/me/leaves', data);
  return response.data;
};

export const getSalaries = async () => {
  const response = await api.get('/me/salaries');
  return response.data;
};
