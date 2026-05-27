import { useState, useEffect } from "react";
import { Plus, Search, Shield, User, Edit, Power, ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "../lib/utils";
import AddAdminModal from "../components/admins/AddAdminModal";
import { useDispatch, useSelector } from "react-redux";
import { fetchAdmins, toggleAdminStatus } from "../redux/slices/adminSlice";
import ErrorBanner from "../components/common/ErrorBanner";
import { TableSkeleton } from "../components/common/Skeleton";

export default function AdminManagement() {
  const dispatch = useDispatch();
  const { list: admins, loading, error } = useSelector((state) => state.admins);

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [adminToEdit, setAdminToEdit] = useState(null);

  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;



  // Pagination Logic
  const totalPages = Math.ceil(admins.length / itemsPerPage);
  const paginatedAdmins = admins.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      const params = {};
      if (searchQuery) params.search = searchQuery;
      if (statusFilter !== "All") params.status = statusFilter;
      dispatch(fetchAdmins(params));
    }, 500);
    return () => clearTimeout(timer);
  }, [dispatch, searchQuery, statusFilter]);

  const handleOpenAddModal = () => {
    setAdminToEdit(null);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (admin) => {
    setAdminToEdit(admin);
    setIsModalOpen(true);
  };

  const handleToggleStatus = async (admin) => {
    const action = admin.status === 'Active' ? 'deactivate' : 'activate';
    if (window.confirm(`Are you sure you want to ${action} this admin?`)) {
      await dispatch(toggleAdminStatus(admin.id));
    }
  };

  const stats = [
    { title: "Total Admins", value: admins.length.toString(), valueColor: "text-gray-900", icon: true },
    { title: "Active", value: admins.filter(a => a.status === 'Active').length.toString(), valueColor: "text-emerald-600" },
    { title: "Inactive", value: admins.filter(a => a.status === 'Inactive').length.toString(), valueColor: "text-rose-600" },
    { title: "Super Admins", value: admins.filter(a => a.role === 'Super Admin').length.toString(), valueColor: "text-fuchsia-600" },
  ];

  return (
    <div className="pb-8 space-y-6">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Admin Management</h2>
          <p className="text-gray-500 mt-1">Manage admin users and role-based permissions</p>
        </div>
        <button 
          onClick={handleOpenAddModal}
          className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-xl text-sm font-semibold shadow-md shadow-blue-500/20 transition-all flex items-center gap-2"
        >
          <Plus size={18} />
          Add Admin
        </button>
      </div>

      <ErrorBanner
        title="Failed to load admins"
        message={error}
        onRetry={() => {
          const params = {};
          if (searchQuery) params.search = searchQuery;
          if (statusFilter !== "All") params.status = statusFilter;
          dispatch(fetchAdmins(params));
        }}
      />

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, i) => (
          <div key={i} className="glass-panel rounded-2xl p-6 relative overflow-hidden group hover:shadow-lg transition-all flex items-center gap-4">
            {stat.icon && (
              <div className="h-12 w-12 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center shrink-0 border border-blue-100">
                <Shield size={24} />
              </div>
            )}
            <div className="flex flex-col justify-center">
              <h3 className={cn("text-3xl font-bold mb-1", stat.valueColor)}>{stat.value}</h3>
              <p className="text-sm font-medium text-gray-500">{stat.title}</p>
            </div>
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
                placeholder="Search by name or email..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                className="block w-full pl-11 pr-4 py-2.5 border border-white/60 rounded-xl bg-white/60 text-sm placeholder-gray-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all shadow-sm"
              />
            </div>
          </div>
          <div className="w-full md:w-64">
            <label className="block text-sm font-semibold text-gray-700 mb-2">Status</label>
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="block w-full px-4 py-2.5 border border-white/60 rounded-xl bg-white/60 text-sm text-gray-900 focus:outline-none focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all shadow-sm appearance-none cursor-pointer"
            >
              <option value="All">All</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-max">
            <thead>
              <tr className="bg-white/40 border-b border-white/40">
                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Admin</th>
                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Role</th>
                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Permissions</th>
                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Created Date</th>
                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/40 bg-white/10">
              {loading && admins.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-6 py-4">
                    <TableSkeleton rows={8} cols={6} />
                  </td>
                </tr>
              ) : admins.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-6 py-10 text-center">
                    <p className="text-sm font-medium text-gray-500">No admins found matching your filters.</p>
                  </td>
                </tr>
              ) : (
                paginatedAdmins.map((admin) => (
                  <tr key={admin.id} className="hover:bg-white/30 transition-colors">
                    <td className="px-6 py-5 whitespace-nowrap">
                      <div className="flex items-center gap-4">
                        <div className="h-10 w-10 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold shadow-sm shrink-0">
                          <User size={18} />
                        </div>
                        <div className="flex flex-col">
                          <p className="text-sm font-bold text-gray-900">{admin.name}</p>
                          <p className="text-xs text-gray-500 font-medium">{admin.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-5 whitespace-nowrap">
                      <span className={cn(
                        "inline-flex items-center px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border",
                        admin.role === 'Super Admin' 
                          ? "bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200"
                          : admin.role === 'HR Admin'
                          ? "bg-indigo-50 text-indigo-700 border-indigo-200"
                          : admin.role === 'Finance Admin'
                          ? "bg-amber-50 text-amber-700 border-amber-200"
                          : admin.role === 'Manager'
                          ? "bg-blue-50 text-blue-700 border-blue-200"
                          : "bg-gray-50 text-gray-700 border-gray-200"
                      )}>
                        {admin.role || "No Role"}
                      </span>
                    </td>
                    <td className="px-6 py-5 whitespace-nowrap">
                      <div className="flex flex-wrap gap-2 max-w-[300px]">
                        {admin.role === 'Super Admin' ? (
                          <span className="inline-flex items-center px-2 py-1 rounded-md text-xs font-semibold bg-blue-100 text-blue-700">All Access</span>
                        ) : (
                          admin.permissions.slice(0, 3).map((perm, idx) => (
                            <span 
                              key={idx}
                              className="inline-flex items-center px-2 py-1 rounded-md text-xs font-semibold bg-gray-100 text-gray-700"
                            >
                              {perm}
                            </span>
                          ))
                        )}
                        {admin.permissions.length > 3 && admin.role !== 'Super Admin' && (
                          <span className="inline-flex items-center px-2 py-1 rounded-md text-xs font-semibold bg-gray-50 text-gray-500">
                            +{admin.permissions.length - 3}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-5 whitespace-nowrap text-sm font-bold text-gray-700">
                      {new Date(admin.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-5 whitespace-nowrap">
                      <span className={cn(
                        "inline-flex items-center px-3 py-1 rounded-full text-xs font-bold border",
                        admin.status === 'Active' 
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                          : "bg-rose-50 text-rose-700 border-rose-200"
                      )}>
                        {admin.status}
                      </span>
                    </td>
                    <td className="px-6 py-5 whitespace-nowrap text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button 
                          onClick={() => handleOpenEditModal(admin)}
                          className="text-blue-600 hover:bg-blue-50 transition-colors p-2 rounded-lg inline-flex items-center justify-center"
                        >
                          <Edit size={18} />
                        </button>
                        <button 
                          onClick={() => handleToggleStatus(admin)}
                          className={cn(
                            "transition-colors p-2 rounded-lg inline-flex items-center justify-center",
                            admin.status === 'Active' ? "text-rose-600 hover:bg-rose-50" : "text-emerald-600 hover:bg-emerald-50"
                          )}
                          title={admin.status === 'Active' ? "Deactivate" : "Activate"}
                        >
                          <Power size={18} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="p-4 border-t border-white/40 bg-white/30 flex items-center justify-between">
            <p className="text-xs text-gray-500 font-medium">
              Showing {(currentPage - 1) * itemsPerPage + 1} to {Math.min(currentPage * itemsPerPage, admins.length)} of {admins.length}
            </p>
            <div className="flex items-center gap-1">
              <button 
                onClick={() => setCurrentPage(p => Math.max(p - 1, 1))} 
                disabled={currentPage === 1} 
                className="p-1.5 border border-gray-200 rounded-lg hover:bg-white disabled:opacity-50"
              >
                <ChevronLeft size={16}/>
              </button>
              {[...Array(totalPages)].map((_, i) => (
                <button 
                  key={i} 
                  onClick={() => setCurrentPage(i+1)} 
                  className={cn(
                    "w-8 h-8 text-xs font-bold rounded-lg", 
                    currentPage === i+1 ? "bg-blue-600 text-white" : "hover:bg-white text-gray-600"
                  )}
                >
                  {i+1}
                </button>
              ))}
              <button 
                onClick={() => setCurrentPage(p => Math.min(p + 1, totalPages))} 
                disabled={currentPage === totalPages} 
                className="p-1.5 border border-gray-200 rounded-lg hover:bg-white disabled:opacity-50"
              >
                <ChevronRight size={16}/>
              </button>
            </div>
          </div>
        )}
      </div>
      
      <AddAdminModal 
        key={isModalOpen ? (adminToEdit?.id || 'new') : 'closed'}
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        adminToEdit={adminToEdit}
      />
    </div>
  );
}
