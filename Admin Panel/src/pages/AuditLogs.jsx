import { useState, useEffect } from "react";
import { Download, Shield, Calendar as CalendarIcon, User, Search, ChevronLeft, ChevronRight } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { fetchAuditLogs } from "../redux/slices/auditSlice";
import { cn } from "../lib/utils";
import ErrorBanner from "../components/common/ErrorBanner";

// Helper: parse JSON safely
function safeParse(val) {
  if (!val || val === 'null') return null;
  try {
    return typeof val === 'string' ? JSON.parse(val) : val;
  } catch {
    return null;
  }
}

// Helper: extract target employee name from new_value or old_value
function getTargetName(log) {
  const nv = safeParse(log.new_value);
  const ov = safeParse(log.old_value);

  // Attendance: employeeName is stored in newValue
  if (nv?.employeeName) return nv.employeeName;
  if (ov?.employeeName) return ov.employeeName;

  // Employee module: name field
  if (log.module === 'employee') {
    if (nv?.name) return nv.name;
    if (ov?.name) return ov.name;
  }

  // Leave: employeeName from newValue
  if (log.module === 'leave') {
    if (nv?.employeeName) return nv.employeeName;
    if (ov?.employeeName) return ov.employeeName;
  }

  // Auth: email
  if (log.module === 'auth' && nv?.email) return nv.email;

  // Salary
  if (log.module === 'salary' && nv?.employeeName) return nv.employeeName;

  return null;
}

// Helper: Build a human-readable description
function getActionDescription(log) {
  const nv = safeParse(log.new_value);
  const targetName = getTargetName(log);

  switch (log.action) {
    case 'login':
      return `${log.userName || 'User'} logged in (${nv?.role || 'Unknown role'})`;
    case 'logout':
      return `${log.userName || 'User'} logged out`;
    case 'check_in':
      return `${log.userName || 'Employee'} checked in at ${nv?.time || '--'}`;
    case 'check_out':
      return `${log.userName || 'Employee'} checked out at ${nv?.checkOut || '--'}`;
    case 'manual_create':
      return `Admin marked attendance for ${targetName || 'employee'} — ${nv?.status || ''}`;
    case 'manual_update':
      return `Admin updated attendance of ${targetName || 'employee'} — ${nv?.status || ''}`;
    case 'patch_update':
      return `Admin modified attendance of ${targetName || 'employee'} — ${nv?.status || ''}`;
    case 'bulk_manual_entry':
      return `Bulk attendance for ${nv?.count || 0} employees — ${nv?.status || ''}`;
    case 'apply_leave':
      return `${targetName || 'Employee'} applied for ${nv?.type || ''} leave (${nv?.totalDays || nv?.total_days || '?'} days)`;
    case 'manager_approval': {
      const ms = nv?.managerStatus || nv?.manager_status || '';
      return `Manager ${ms.toLowerCase()} leave of ${targetName || 'employee'}`;
    }
    case 'admin_approval': {
      const as = nv?.adminStatus || nv?.admin_status || '';
      return `Admin ${as.toLowerCase()} leave of ${targetName || 'employee'}`;
    }
    case 'create':
      if (log.module === 'employee') return `Created new employee: ${targetName || '--'}`;
      return `Created ${log.module} record`;
    case 'update':
      if (log.module === 'employee') return `Updated employee profile: ${targetName || '--'}`;
      return `Updated ${log.module} record`;
    case 'deactivate':
      return `Deactivated employee: ${targetName || '--'}`;
    case 'toggle_status':
      return `Toggled status of ${targetName || 'employee'} → ${nv?.status || ''}`;
    case 'calculate':
    case 'recalculate':
      return `${log.action === 'recalculate' ? 'Recalculated' : 'Calculated'} salary for ${targetName || 'employee'}`;
    case 'status_update':
      return `Salary status changed for ${targetName || 'employee'} → ${nv?.status || ''}`;
    case 'update_settings':
      return `Updated system configuration`;
    default:
      return `${log.action.replace(/_/g, ' ')}`;
  }
}

// Helper: Get action badge color
function getActionColor(action) {
  if (action === 'login' || action === 'logout') return 'bg-sky-50 text-sky-700 border-sky-200';
  if (action.includes('bulk')) return 'bg-amber-50 text-amber-700 border-amber-200';
  if (action.includes('reject') || action === 'deactivate') return 'bg-red-50 text-red-700 border-red-200';
  if (action.includes('approv') || action === 'create') return 'bg-emerald-50 text-emerald-700 border-emerald-200';
  return 'bg-violet-50 text-violet-700 border-violet-200';
}

export default function AuditLogs() {
  const dispatch = useDispatch();
  const { list: auditLogs, total, loading, error } = useSelector((state) => state.audit);
  const [searchQuery, setSearchQuery] = useState("");
  const [moduleFilter, setModuleFilter] = useState("All");
  const [page, setPage] = useState(1);
  const limit = 10;

  useEffect(() => {
    dispatch(fetchAuditLogs({ 
      module: moduleFilter === 'All' ? undefined : moduleFilter,
      search: searchQuery || undefined,
      limit,
      offset: (page - 1) * limit
    }));
  }, [dispatch, moduleFilter, searchQuery, page]);

  const stats = [
    { title: "Total Logs", value: total.toString(), icon: Shield, color: "text-blue-600", bg: "bg-blue-50" },
    { title: "Active Tracking", value: "Enabled", icon: CalendarIcon, color: "text-emerald-600", bg: "bg-emerald-50" },
    { title: "System Health", value: "Good", icon: User, color: "text-fuchsia-600", bg: "bg-fuchsia-50" },
  ];

  const totalPages = Math.ceil(total / limit);

  return (
    <div className="pb-8 space-y-6">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <Shield size={28} className="text-violet-600" />
            <h2 className="text-2xl font-bold text-gray-900">Audit Logs</h2>
          </div>
          <p className="text-gray-500 mt-1">Complete transparency of all user and system actions</p>
        </div>
        <button className="bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 px-5 py-2.5 rounded-xl text-sm font-semibold shadow-sm transition-all flex items-center gap-2">
          <Download size={18} />
          Export CSV
        </button>
      </div>

      <ErrorBanner
        title="Failed to load audit logs"
        message={error}
        onRetry={() => {
          dispatch(fetchAuditLogs({
            module: moduleFilter === 'All' ? undefined : moduleFilter,
            search: searchQuery || undefined,
            limit,
            offset: (page - 1) * limit
          }));
        }}
      />

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {stats.map((stat, i) => (
          <div key={i} className="glass-panel rounded-2xl p-6 flex items-center gap-4 hover:shadow-lg transition-all">
            <div className={cn("h-12 w-12 rounded-full flex items-center justify-center shrink-0 border", stat.bg, stat.color)}>
              <stat.icon size={24} />
            </div>
            <div>
              <h3 className="text-2xl font-bold text-gray-900">{stat.value}</h3>
              <p className="text-sm font-medium text-gray-500">{stat.title}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Main Table Container */}
      <div className="glass-panel rounded-3xl overflow-hidden flex flex-col">
        {/* Toolbar */}
        <div className="p-6 border-b border-white/40 bg-white/30 flex flex-wrap gap-4">
          <div className="flex-[2] min-w-[250px]">
            <label className="block text-sm font-semibold text-gray-700 mb-2">Search Actions</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                <Search className="h-4 w-4 text-gray-400" />
              </div>
              <input
                type="text"
                placeholder="Search by action or module..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
                className="block w-full pl-11 pr-4 py-2.5 border border-white/60 rounded-xl bg-white/60 text-sm placeholder-gray-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-violet-500 focus:border-violet-500 transition-all shadow-sm"
              />
            </div>
          </div>
          
          <div className="flex-1 min-w-[150px]">
            <label className="block text-sm font-semibold text-gray-700 mb-2">Module</label>
            <select 
              value={moduleFilter}
              onChange={(e) => {
                setModuleFilter(e.target.value);
                setPage(1);
              }}
              className="w-full border border-white/60 rounded-xl px-4 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-violet-500 bg-white/60 shadow-sm appearance-none cursor-pointer"
            >
              <option value="All">All Modules</option>
              <option value="auth">Auth (Login/Logout)</option>
              <option value="employee">Employee</option>
              <option value="attendance">Attendance</option>
              <option value="leave">Leave</option>
              <option value="salary">Salary</option>
              <option value="settings">Settings</option>
            </select>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-max">
            <thead>
              <tr className="bg-white/40 border-b border-white/40">
                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Performed By</th>
                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Role</th>
                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Action</th>
                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Description</th>
                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Module</th>
                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Date/Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/40 bg-white/10">
              {loading ? (
                <tr>
                  <td colSpan="6" className="px-6 py-10 text-center">
                    <div className="flex justify-center items-center gap-3">
                      <div className="w-5 h-5 border-2 border-violet-500/30 border-t-violet-500 rounded-full animate-spin"></div>
                      <span className="text-sm font-medium text-gray-500">Loading audit logs...</span>
                    </div>
                  </td>
                </tr>
              ) : auditLogs.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-6 py-10 text-center text-sm font-medium text-gray-500">
                    No activity logs found.
                  </td>
                </tr>
              ) : (
                auditLogs.map((log) => {
                  const targetName = getTargetName(log);
                  const description = getActionDescription(log);
                  const nv = safeParse(log.new_value);

                  return (
                    <tr key={log.id} className="hover:bg-white/30 transition-colors">
                      {/* Performed By */}
                      <td className="px-6 py-5 whitespace-nowrap">
                        <div className="flex flex-col">
                          <span className="text-sm font-bold text-gray-900">{log.userName || "System"}</span>
                          <span className="text-xs text-gray-500">ID: {log.userEmpId || 'N/A'}</span>
                          {/* Show target if different from performer */}
                          {targetName && targetName !== log.userName && (
                            <span className="text-[10px] text-violet-600 font-medium mt-0.5">
                              → Target: {targetName}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Role */}
                      <td className="px-6 py-5 whitespace-nowrap">
                        <span className={cn(
                          "inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider",
                          log.userRole === 'Super Admin' ? "bg-purple-50 text-purple-700 border border-purple-100" :
                          log.userRole === 'Manager' ? "bg-blue-50 text-blue-700 border border-blue-100" :
                          "bg-gray-50 text-gray-700 border border-gray-100"
                        )}>
                          {log.userRole || 'System'}
                        </span>
                      </td>

                      {/* Action Badge */}
                      <td className="px-6 py-5">
                        <span className={cn(
                          "inline-flex items-center w-fit px-2.5 py-0.5 rounded-full text-[10px] font-bold border",
                          getActionColor(log.action)
                        )}>
                          {log.action.replace(/_/g, ' ')}
                        </span>
                      </td>

                      {/* Description */}
                      <td className="px-6 py-5">
                        <div className="flex flex-col gap-0.5 max-w-[280px]">
                          <span className="text-xs text-gray-700 font-medium leading-relaxed">
                            {description}
                          </span>
                          {/* For bulk: show employee list */}
                          {log.action === 'bulk_manual_entry' && nv?.employees && (
                            <span className="text-[10px] text-gray-400 truncate" title={nv.employees.join(', ')}>
                              {nv.employees.join(', ')}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Module */}
                      <td className="px-6 py-5 whitespace-nowrap">
                        <span className="text-sm font-bold text-gray-600 capitalize">
                          {log.module}
                        </span>
                      </td>

                      {/* Date/Time */}
                      <td className="px-6 py-5 whitespace-nowrap text-sm text-gray-500 font-medium">
                        {new Date(log.created_at).toLocaleString()}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="p-6 border-t border-white/40 bg-white/30 flex items-center justify-between">
          <p className="text-sm text-gray-500 font-medium">
            Showing <span className="text-gray-900 font-bold">{Math.min(auditLogs.length, limit)}</span> of <span className="text-gray-900 font-bold">{total}</span> logs
          </p>
          <div className="flex items-center gap-2">
            <button 
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page === 1 || loading}
              className="px-4 py-2 text-sm font-bold text-gray-600 bg-white border border-gray-200 rounded-xl hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-sm flex items-center gap-1"
            >
              <ChevronLeft size={16} />
              Previous
            </button>
            <div className="flex items-center gap-1">
              {[...Array(totalPages)].map((_, i) => {
                const p = i + 1;
                if (p === 1 || p === totalPages || Math.abs(p - page) <= 1) {
                  return (
                    <button
                      key={p}
                      onClick={() => setPage(p)}
                      className={cn(
                        "w-10 h-10 rounded-xl text-sm font-bold transition-all shadow-sm",
                        page === p 
                          ? "bg-violet-600 text-white" 
                          : "bg-white text-gray-600 border border-gray-200 hover:bg-gray-50"
                      )}
                    >
                      {p}
                    </button>
                  );
                } else if (p === page - 2 || p === page + 2) {
                  return <span key={p} className="px-1 text-gray-400">...</span>;
                }
                return null;
              })}
            </div>
            <button 
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              disabled={page === totalPages || loading}
              className="px-4 py-2 text-sm font-bold text-gray-600 bg-white border border-gray-200 rounded-xl hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-sm flex items-center gap-1"
            >
              Next
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
