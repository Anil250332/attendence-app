import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import AdminLayout from "./components/layout/AdminLayout";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import AttendanceControl from "./pages/AttendanceControl";
import LeaveManagement from "./pages/LeaveManagement";
import EmployeeManagement from "./pages/EmployeeManagement";
import Reports from "./pages/Reports";
import DailyReports from "./pages/DailyReports";
import SalaryManagement from "./pages/SalaryManagement";
import AuditLogs from "./pages/AuditLogs";
import AdminManagement from "./pages/AdminManagement";
import Settings from "./pages/Settings";
import ErrorBoundary from "./components/common/ErrorBoundary";
import { ToastProvider } from "./context/ToastContext";
import { ProtectedRoute } from "./context/ProtectedRoute";

function App() {
  return (
    <Router>
      <ErrorBoundary>
        <ToastProvider>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/" element={<AdminLayout />}>
              <Route index element={<Dashboard />} />
              
              <Route path="attendance" element={
                <ProtectedRoute permission="attendance">
                  <AttendanceControl />
                </ProtectedRoute>
              } />
              
              <Route path="leaves" element={
                <ProtectedRoute permission="leaves">
                  <LeaveManagement />
                </ProtectedRoute>
              } />
              
              <Route path="employees" element={
                <ProtectedRoute permission="employees">
                  <EmployeeManagement />
                </ProtectedRoute>
              } />
              
              <Route path="reports" element={
                <ProtectedRoute permission="reports">
                  <Reports />
                </ProtectedRoute>
              } />
              
              <Route path="daily-reports" element={
                <ProtectedRoute permission="reports">
                  <DailyReports />
                </ProtectedRoute>
              } />
              
              <Route path="salary" element={
                <ProtectedRoute permission="salary">
                  <SalaryManagement />
                </ProtectedRoute>
              } />
              
              <Route path="audit" element={
                <ProtectedRoute permission="audit">
                  <AuditLogs />
                </ProtectedRoute>
              } />
              
              <Route path="admins" element={
                <ProtectedRoute permission="admins" superOnly={true}>
                  <AdminManagement />
                </ProtectedRoute>
              } />
              
              <Route path="settings" element={
                <ProtectedRoute permission="settings">
                  <Settings />
                </ProtectedRoute>
              } />
            </Route>
          </Routes>
        </ToastProvider>
      </ErrorBoundary>
    </Router>
  );
}

export default App;
