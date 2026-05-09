import { configureStore } from '@reduxjs/toolkit';
import authReducer from './slices/authSlice';
import employeeReducer from './slices/employeeSlice';
import attendanceReducer from './slices/attendanceSlice';
import leaveReducer from './slices/leaveSlice';
import salaryReducer from './slices/salarySlice';
import auditReducer from './slices/auditSlice';
import settingsReducer from './slices/settingsSlice';
import reportReducer from './slices/reportSlice';
import adminReducer from './slices/adminSlice';
import dailyReportReducer from './slices/dailyReportSlice';

const store = configureStore({
  reducer: {
    auth: authReducer,
    employees: employeeReducer,
    attendance: attendanceReducer,
    leaves: leaveReducer,
    salaries: salaryReducer,
    audit: auditReducer,
    settings: settingsReducer,
    reports: reportReducer,
    admins: adminReducer,
    dailyReports: dailyReportReducer,
  },
});

export default store;
