import { useState, useEffect } from "react";
import { Search, Calendar, Eye, Check, XCircle } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { fetchLeaves, updateLeaveStatus } from "../redux/slices/leaveSlice";
import { cn } from "../lib/utils";
import LeaveDetailsModal from "../components/leaves/LeaveDetailsModal";
import ErrorBanner from "../components/common/ErrorBanner";

export default function LeaveManagement() {
  const dispatch = useDispatch();
  const { list: leaveRequests, pagination, loading, error } = useSelector((state) => state.leaves);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [selectedRequest, setSelectedRequest] = useState(null);

  const [page, setPage] = useState(1);

  useEffect(() => {
    const delayDebounce = setTimeout(() => {
      dispatch(fetchLeaves({ 
        adminStatus: statusFilter === 'All' ? undefined : statusFilter,
        search: searchQuery || undefined,
        page,
        limit: 10
      }));
    }, 300);

    return () => clearTimeout(delayDebounce);
  }, [dispatch, statusFilter, searchQuery, page]);

  const handleStatusUpdate = async (id, status) => {
    if (status === 'Rejected') {
      const reason = prompt("Enter rejection reason:");
      if (!reason) return;
      await dispatch(updateLeaveStatus({ id, status, rejectionReason: reason }));
    } else {
      await dispatch(updateLeaveStatus({ id, status }));
    }
  };

  const stats = [
       { 
      title: "Total Requests", 
      value: (pagination?.total || 0).toString(), 
      valueColor: "text-gray-900" 
    },
    { 
      title: "Pending Requests", 
      value: leaveRequests.filter(r => r.adminStatus === 'Pending').length.toString(), 
      valueColor: "text-amber-600" 
    },
    { 
      title: "Approved Requests", 
      value: leaveRequests.filter(r => r.adminStatus === 'Approved').length.toString(), 
      valueColor: "text-emerald-600" 
    },
 
   
  ];

  const getStatusBadge = (status) => {
    switch (status) {
      case "Approved":
        return <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">Approved</span>;
      case "Pending":
        return <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">Pending</span>;
      case "Rejected":
        return <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">Rejected</span>;
      default:
        return <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-gray-50 text-gray-700 border border-gray-200">{status}</span>;
    }
  };

  return (
    <div className="pb-8">
      {/* Header Section */}
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-gray-900">Leave Management</h2>
        <p className="text-gray-500 mt-1">Review and manage employee leave requests</p>
      </div>

      <ErrorBanner
        title="Failed to load leaves"
        message={error}
        onRetry={() => {
          dispatch(fetchLeaves({
            adminStatus: statusFilter === 'All' ? undefined : statusFilter,
            search: searchQuery || undefined,
            page,
            limit: 10
          }));
        }}
      />

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
        {stats.map((stat, i) => (
          <div key={i} className="glass-panel rounded-2xl p-6 relative overflow-hidden group hover:shadow-xl hover:shadow-violet-500/5 transition-all duration-300 flex flex-col justify-center">
            <h3 className={cn("text-3xl font-bold mb-2", stat.valueColor)}>{stat.value}</h3>
            <p className="text-sm font-medium text-gray-500">{stat.title}</p>
            <div className="absolute -bottom-4 -right-4 w-24 h-24 rounded-full bg-violet-400/10 blur-2xl opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none"></div>
          </div>
        ))}
      </div>

      {/* Main Table Container */}
      <div className="glass-panel rounded-3xl overflow-hidden flex flex-col">
        {/* Toolbar */}
        <div className="p-6 border-b border-white/40 bg-white/30 flex flex-col md:flex-row gap-6">
          <div className="flex-1">
            <label className="block text-sm font-semibold text-gray-700 mb-2">Search</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                <Search className="h-4 w-4 text-gray-400" />
              </div>
              <input
                type="text"
                placeholder="Search by name or employee ID..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1); // Reset to page 1 on search
                }}
                className="block w-full pl-11 pr-4 py-2.5 border border-white/60 rounded-xl bg-white/60 text-sm placeholder-gray-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-violet-500 focus:border-violet-500 transition-all shadow-sm"
              />
            </div>
          </div>
          <div className="w-full md:w-64">
            <label className="block text-sm font-semibold text-gray-700 mb-2">Status</label>
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1); // Reset to page 1 on filter
              }}
              className="block w-full px-4 py-2.5 border border-white/60 rounded-xl bg-white/60 text-sm text-gray-900 focus:outline-none focus:bg-white focus:ring-2 focus:ring-violet-500 focus:border-violet-500 transition-all shadow-sm appearance-none cursor-pointer"
            >
              <option value="All">All Statuses</option>
              <option value="Pending">Pending</option>
              <option value="Approved">Approved</option>
              <option value="Rejected">Rejected</option>
            </select>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-white/40 border-b border-white/40">
                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Employee</th>
                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Leave Type</th>
                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Dates</th>
                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Days</th>
                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Manager Status</th>
                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Admin Status</th>
                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/40 bg-white/10">
              {loading ? (
                <tr>
                  <td colSpan="7" className="px-6 py-10 text-center">
                    <div className="flex justify-center items-center gap-3">
                      <div className="w-5 h-5 border-2 border-violet-500/30 border-t-violet-500 rounded-full animate-spin"></div>
                      <span className="text-sm font-medium text-gray-500">Loading leave requests...</span>
                    </div>
                  </td>
                </tr>
              ) : leaveRequests.length === 0 ? (
                <tr>
                  <td colSpan="7" className="px-6 py-10 text-center">
                    <p className="text-sm font-medium text-gray-500">No leave requests found.</p>
                  </td>
                </tr>
              ) : (
                leaveRequests.map((req) => {
                  // If it's a manager or person with no manager, hide manager status
                  const isIndependent = req.employeeRole === 'Manager' || !req.managerId;
                  const canAdminApprove = req.adminStatus === 'Pending' && (isIndependent || req.managerStatus === 'Approved');

                  return (
                    <tr key={req.id} className="hover:bg-white/30 transition-colors">
                      <td className="px-6 py-5 whitespace-nowrap">
                        <div className="flex flex-col">
                          <p className="text-sm font-bold text-gray-900">{req.employeeName}</p>
                          <div className="flex items-center gap-2">
                            <p className="text-xs text-gray-500 font-medium">{req.empId}</p>
                            <span className="text-[10px] bg-gray-100 px-1.5 py-0.5 rounded text-gray-600 font-bold uppercase">{req.employeeRole}</span>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-5 whitespace-nowrap">
                        <span className="text-sm text-gray-700 font-medium">{req.type}</span>
                      </td>
                      <td className="px-6 py-5 whitespace-nowrap">
                        <div className="flex items-center gap-2 text-sm text-gray-700 font-medium">
                          <Calendar size={14} className="text-gray-400" />
                          {new Date(req.startDate).toLocaleDateString()} - {new Date(req.endDate).toLocaleDateString()}
                        </div>
                      </td>
                      <td className="px-6 py-5 whitespace-nowrap">
                        <span className="text-sm font-bold text-gray-900">{req.totalDays}</span>
                      </td>
                      <td className="px-6 py-5 whitespace-nowrap">
                        {isIndependent ? (
                          <span className="text-gray-400 font-bold">-</span>
                        ) : (
                          getStatusBadge(req.managerStatus)
                        )}
                      </td>
                      <td className="px-6 py-5 whitespace-nowrap">
                        {getStatusBadge(req.adminStatus)}
                      </td>
                      <td className="px-6 py-5 whitespace-nowrap text-center">
                        <div className="flex items-center justify-center gap-2">
                          <button 
                            onClick={() => setSelectedRequest(req)}
                            className="text-violet-600 hover:bg-violet-50 transition-colors p-2 rounded-lg inline-flex items-center justify-center border border-violet-100"
                            title="View Details"
                          >
                            <Eye size={18} />
                          </button>
                          
                          {canAdminApprove && (
                            <>
                              <button 
                                onClick={() => handleStatusUpdate(req.id, 'Approved')}
                                className="text-emerald-600 hover:bg-emerald-50 transition-colors p-2 rounded-lg inline-flex items-center justify-center border border-emerald-100"
                                title="Quick Approve"
                              >
                                <Check size={18} />
                              </button>
                              <button 
                                onClick={() => handleStatusUpdate(req.id, 'Rejected')}
                                className="text-rose-600 hover:bg-rose-50 transition-colors p-2 rounded-lg inline-flex items-center justify-center border border-rose-100"
                                title="Quick Reject"
                              >
                                <XCircle size={18} />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Controls */}
        <div className="p-6 border-t border-white/40 bg-white/30 flex items-center justify-between">
          <p className="text-sm text-gray-500 font-medium">
            Showing <span className="text-gray-900 font-bold">{leaveRequests.length}</span> of <span className="text-gray-900 font-bold">{pagination?.total || 0}</span> results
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
      
      {/* Details Modal */}
      <LeaveDetailsModal 
        request={selectedRequest} 
        onClose={() => setSelectedRequest(null)} 
      />
    </div>
  );
}
