import { useState, useEffect } from "react";
import { 
  Search, 
  Filter, 
  Download, 
  UserCheck, 
  UserX, 
  Clock, 
  Users,
  MoreVertical,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Eye,
  Edit
} from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { fetchAttendance } from "../redux/slices/attendanceSlice";
import { fetchEmployees } from "../redux/slices/employeeSlice";
import { cn } from "../lib/utils";
import AddManualAttendanceModal from "../components/attendance/AddManualAttendanceModal";
import AttendanceDetailsModal from "../components/attendance/AttendanceDetailsModal";
import EditAttendanceModal from "../components/attendance/EditAttendanceModal";
import ErrorBanner from "../components/common/ErrorBanner";
import Skeleton, { TableSkeleton } from "../components/common/Skeleton";

import { socketService } from "../lib/socket";

export default function AttendanceControl() {
  const dispatch = useDispatch();
  const { list: attendanceData, pagination, stats: attendanceStats, loading, error } = useSelector((state) => state.attendance);
  const { list: employees } = useSelector((state) => state.employees);
  
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [page, setPage] = useState(1);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedEmployeeForDetails, setSelectedEmployeeForDetails] = useState(null);
  const [selectedEmployeeForEdit, setSelectedEmployeeForEdit] = useState(null);
  
  const refreshAttendance = () => {
    dispatch(fetchAttendance({ 
      date: selectedDate, 
      search: searchQuery || undefined,
      page,
      limit: 10
    }));
  };

  useEffect(() => {
    const delayDebounce = setTimeout(() => {
      refreshAttendance();
    }, 300);

    return () => clearTimeout(delayDebounce);
  }, [dispatch, selectedDate, searchQuery, page]);

  useEffect(() => {
    dispatch(fetchEmployees());
    
    // Listen for real-time updates
    socketService.onDataRefresh(() => {
      console.log('[Socket] Refreshing attendance control data...');
      refreshAttendance();
    });

    return () => {
      socketService.offDataRefresh();
    };
  }, [dispatch]);

  const handleRetry = () => {
    dispatch(fetchAttendance({
      date: selectedDate,
      search: searchQuery || undefined,
      page,
      limit: 10
    }));
  };

  const handleExport = () => {
    if (!attendanceData.length) return;
    
    const headers = ["Employee Name", "Emp ID", "Date", "Check In", "Check Out", "Status", "Manual Entry", "Reason"];
    const csvContent = [
      headers.join(","),
      ...attendanceData.map(att => [
        `"${att.employeeName}"`,
        `"${att.empId}"`,
        `"${att.date}"`,
        `"${att.checkIn || '--'}"`,
        `"${att.checkOut || '--'}"`,
        `"${att.status}"`,
        `"${att.isManualEntry ? 'Yes' : 'No'}"`,
        `"${att.manualEntryReason || ''}"`
      ].join(","))
    ].join("\n");

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `attendance_${selectedDate}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const stats = [
    { title: "Total Employees", value: employees.length.toString(), icon: Users, color: "text-violet-600", bg: "bg-violet-100" },
    { title: "Present Today", value: ((attendanceStats?.Present || 0) + (attendanceStats?.WFH || 0)).toString(), icon: UserCheck, color: "text-emerald-600", bg: "bg-emerald-100" },
    { title: "Absent Today", value: (attendanceStats?.Absent || 0).toString(), icon: UserX, color: "text-rose-600", bg: "bg-rose-100" },
    { title: "Late Arrivals", value: (attendanceStats?.Late || 0).toString(), icon: Clock, color: "text-amber-600", bg: "bg-amber-100" },
  ];

  const getStatusBadge = (status) => {
    switch (status) {
      case "Present":
        return <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-100 text-emerald-700 border border-emerald-200"><CheckCircle2 size={12} /> Present</span>;
      case "Absent":
        return <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-rose-100 text-rose-700 border border-rose-200"><XCircle size={12} /> Absent</span>;
      case "Late":
        return <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-amber-100 text-amber-700 border border-amber-200"><AlertCircle size={12} /> Late</span>;
      default:
        return <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-700 border border-gray-200">{status}</span>;
    }
  };

  return (
    <div className="pb-8">
      {/* Header Section */}
      <div className="mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Attendance Control</h2>
          <p className="text-gray-500 mt-1">Manage and monitor employee attendance records.</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <input 
              type="date" 
              className="glass-panel border-white/40 rounded-xl px-4 py-2 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-violet-500 shadow-sm bg-white/50" 
              value={selectedDate}
              onChange={(e) => {
                setSelectedDate(e.target.value);
                setPage(1);
              }}
            />
            
          </div>
          <button 
            onClick={() => setIsModalOpen(true)}
            className="bg-linear-to-r from-violet-600 to-fuchsia-600 text-white px-5 py-2 rounded-xl text-sm font-semibold shadow-md shadow-violet-500/20 hover:shadow-lg hover:shadow-violet-500/40 transition-all transform hover:-translate-y-0.5"
          >
            Add Manual Attendance
          </button>
        </div>
      </div>

      <ErrorBanner
        title="Failed to load attendance"
        message={error}
        onRetry={handleRetry}
      />

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {stats.map((stat, i) => (
          <div key={i} className="glass-panel rounded-2xl p-5 flex items-center gap-4 relative overflow-hidden group hover:shadow-xl hover:shadow-violet-500/5 transition-all duration-300">
            <div className={cn("p-3 rounded-xl z-10", stat.bg, stat.color)}>
              <stat.icon size={24} />
            </div>
            <div className="z-10">
              <p className="text-sm font-medium text-gray-500 mb-1">{stat.title}</p>
              <h3 className="text-2xl font-bold text-gray-900">{stat.value}</h3>
            </div>
            <div className={cn("absolute -bottom-4 -right-4 w-20 h-20 rounded-full blur-2xl opacity-50 group-hover:opacity-80 transition-opacity pointer-events-none", stat.bg)}></div>
          </div>
        ))}
      </div>

      {/* Main Table Container */}
      <div className="glass-panel rounded-3xl overflow-hidden flex flex-col">
        {/* Table Toolbar */}
        <div className="p-5 border-b border-white/40 flex flex-col sm:flex-row gap-4 justify-between items-center bg-white/30">
          <div className="relative w-full sm:max-w-xs">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search className="h-4 w-4 text-gray-400" />
            </div>
            <input
              type="text"
              placeholder="Search employees..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              className="block w-full pl-9 pr-3 py-2 border border-white/50 rounded-xl leading-5 bg-white/60 placeholder-gray-500 focus:outline-none focus:bg-white focus:ring-2 focus:ring-violet-500 focus:border-violet-500 sm:text-sm transition-all shadow-sm"
            />
          </div>
          
          <div className="flex items-center gap-3 w-full sm:w-auto">
            <button 
              onClick={handleExport}
              className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2 bg-white/60 border border-white/50 rounded-xl text-sm font-medium text-gray-700 hover:bg-white transition-colors shadow-sm"
            >
              <Download size={16} /> Export CSV
            </button>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-white/40 border-b border-white/40">
                <th className="px-6 py-4 text-xs font-semibold text-gray-600 uppercase tracking-wider">Employee</th>
                <th className="px-6 py-4 text-xs font-semibold text-gray-600 uppercase tracking-wider">Date</th>
                <th className="px-6 py-4 text-xs font-semibold text-gray-600 uppercase tracking-wider">Check In</th>
                <th className="px-6 py-4 text-xs font-semibold text-gray-600 uppercase tracking-wider">Check Out</th>
                <th className="px-6 py-4 text-xs font-semibold text-gray-600 uppercase tracking-wider">Status</th>
                <th className="px-6 py-4 text-xs font-semibold text-gray-600 uppercase tracking-wider">Type</th>
                <th className="px-6 py-4 text-xs font-semibold text-gray-600 uppercase tracking-wider text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/40 bg-white/10">
              {loading && attendanceData.length === 0 ? (
                <tr>
                  <td colSpan="7" className="px-6 py-4">
                    <TableSkeleton rows={8} cols={7} />
                  </td>
                </tr>
              ) : attendanceData.length === 0 ? (
                <tr>
                  <td colSpan="7" className="px-6 py-10 text-center">
                    <p className="text-sm font-medium text-gray-500">No attendance records found.</p>
                  </td>
                </tr>
              ) : (
                attendanceData.map((att) => (
                  <tr key={att.id} className="hover:bg-white/30 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-3">
                        <div className={cn("h-10 w-10 rounded-full flex items-center justify-center font-bold shadow-sm bg-violet-100 text-violet-600")}>
                          {att.employeeName?.charAt(0)}
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-gray-900">{att.employeeName}</p>
                          <p className="text-xs text-gray-500">{att.empId}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="text-sm font-medium text-gray-700">{att.date}</span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="text-sm text-gray-700">{att.checkIn || "--:--"}</span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="text-sm text-gray-700">{att.checkOut || "--:--"}</span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {getStatusBadge(att.status)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={cn("text-xs font-semibold px-2 py-0.5 rounded-md", att.isManualEntry ? "bg-amber-100 text-amber-700" : "bg-blue-100 text-blue-700")}>
                        {att.isManualEntry ? "Manual" : "System"}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-center">
                      <div className="flex items-center justify-center gap-3">
                        <button 
                          onClick={() => setSelectedEmployeeForDetails(att)}
                          className="text-violet-600 hover:bg-violet-50 transition-colors p-2 rounded-lg inline-flex items-center justify-center border border-violet-100"
                        >
                          <Eye size={18} />
                        </button>
                        <button 
                          onClick={() => setSelectedEmployeeForEdit(att)}
                          className="text-emerald-600 hover:bg-emerald-50 transition-colors p-2 rounded-lg inline-flex items-center justify-center border border-emerald-100"
                        >
                          <Edit size={18} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        
        {/* Pagination Footer */}
        <div className="p-4 border-t border-white/40 bg-white/30 flex items-center justify-between">
          <p className="text-sm text-gray-500 font-medium">
            Showing <span className="text-gray-900 font-bold">{attendanceData.length}</span> of <span className="text-gray-900 font-bold">{pagination?.total || 0}</span> employees
          </p>
          <div className="flex gap-2">
            <button 
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page === 1 || loading}
              className="px-4 py-2 border border-white/60 rounded-xl bg-white/60 text-sm font-semibold text-gray-700 hover:bg-white disabled:opacity-50 disabled:cursor-not-allowed transition-all"
            >
              Previous
            </button>
            <div className="flex items-center px-4 bg-violet-50 rounded-xl border border-violet-100">
              <span className="text-sm font-bold text-violet-600">Page {page} of {pagination?.totalPages || 1}</span>
            </div>
            <button 
              onClick={() => setPage(p => Math.min(pagination?.totalPages || 1, p + 1))}
              disabled={page >= (pagination?.totalPages || 1) || loading}
              className="px-4 py-2 border border-white/60 rounded-xl bg-white/60 text-sm font-semibold text-gray-700 hover:bg-white disabled:opacity-50 disabled:cursor-not-allowed transition-all"
            >
              Next
            </button>
          </div>
        </div>
      </div>
      
      {/* Add Manual Attendance Modal */}
      <AddManualAttendanceModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
      />

      {/* Attendance Details Modal */}
      <AttendanceDetailsModal
        attendance={selectedEmployeeForDetails}
        onClose={() => setSelectedEmployeeForDetails(null)}
        onEditClick={(att) => {
          setSelectedEmployeeForDetails(null);
          setSelectedEmployeeForEdit(att);
        }}
      />

      {/* Edit Attendance Modal */}
      <EditAttendanceModal
        attendance={selectedEmployeeForEdit}
        onClose={() => setSelectedEmployeeForEdit(null)}
      />
    </div>
  );
}
