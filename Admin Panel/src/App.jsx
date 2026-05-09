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

function App() {
  return (
    <Router>
      <ErrorBoundary>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/" element={<AdminLayout />}>
            <Route index element={<Dashboard />} />
            <Route path="attendance" element={<AttendanceControl />} />
            <Route path="leaves" element={<LeaveManagement />} />
            <Route path="employees" element={<EmployeeManagement />} />
            <Route path="reports" element={<Reports />} />
            <Route path="daily-reports" element={<DailyReports />} />
            <Route path="salary" element={<SalaryManagement />} />
            <Route path="audit" element={<AuditLogs />} />
            <Route path="admins" element={<AdminManagement />} />
            <Route path="settings" element={<Settings />} />
          </Route>
        </Routes>
      </ErrorBoundary>
    </Router>
  );
}

export default App;
