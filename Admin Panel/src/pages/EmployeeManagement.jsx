import { useState, useEffect } from "react";
import { Search, Plus, Edit, Power, User, Briefcase, ChevronLeft } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { toggleEmployeeStatus, fetchEmployees, fetchAllManagers } from "../redux/slices/employeeSlice";
import { Shield } from "lucide-react";
import { cn } from "../lib/utils";
import AddEmployeeModal from "../components/employees/AddEmployeeModal";
import ErrorBanner from "../components/common/ErrorBanner";
import { TableSkeleton } from "../components/common/Skeleton";

export default function EmployeeManagement() {
  const dispatch = useDispatch();
  const { list: employeesData, total, loading, error } = useSelector((state) => state.employees);
  const [searchQuery, setSearchQuery] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [roleFilter, setRoleFilter] = useState("All");
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [employeeToEdit, setEmployeeToEdit] = useState(null);

  const { managers: allManagersList } = useSelector((state) => state.employees);

  useEffect(() => {
    dispatch(fetchAllManagers());
  }, [dispatch]);



  useEffect(() => {
    const timer = setTimeout(() => {
      const params = {
        limit: 1000 // Fetch all
      };
      if (searchQuery) params.search = searchQuery;
      if (departmentFilter !== "All") params.department = departmentFilter;
      if (statusFilter !== "All") params.status = statusFilter;
      if (roleFilter !== "All") params.role = roleFilter;

      dispatch(fetchEmployees(params));
    }, 500);

    return () => clearTimeout(timer);
  }, [dispatch, searchQuery, departmentFilter, statusFilter, roleFilter]);

  // Department list consistent with AddEmployeeModal
  const departments = [
    "All",
    "Creative teem",
    "Engineering",
    "Marketing",
    "Sales",
    "HR",
    "Operations",
    "Finance"
  ];



  const handleToggleStatus = async (emp) => {
    const action = emp.status === 'Active' ? 'deactivate' : 'activate';
    if (window.confirm(`Are you sure you want to ${action} this employee?`)) {
      await dispatch(toggleEmployeeStatus(emp.id));
    }
  };

  const stats = [
    { title: "Total Employees", value: total.toString(), valueColor: "text-gray-900" },
    { title: "Active", value: employeesData.filter(e => e.status === 'Active').length.toString(), valueColor: "text-emerald-600" },
    { title: "Managers", value: (allManagersList?.length || 0).toString(), valueColor: "text-violet-600" },
    { title: "Departments", value: (departments.length - 1).toString(), valueColor: "text-blue-600" },
  ];

  const paginatedData = employeesData;

  return (
    <div className="pb-8">
      <div className="mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Employee Management</h2>
          <p className="text-gray-500 mt-1">Manage employee profiles and access</p>
        </div>
        <button
          onClick={() => {
            setEmployeeToEdit(null);
            setIsAddModalOpen(true);
          }}
          className="bg-linear-to-r from-violet-600 to-fuchsia-600 text-white px-5 py-2.5 rounded-xl text-sm font-semibold shadow-md flex items-center gap-2"
        >
          <Plus size={18} />
          Add Employee
        </button>
      </div>

      <ErrorBanner
        title="Failed to load employees"
        message={error}
        onRetry={() => dispatch(fetchEmployees())}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {stats.map((stat, i) => (
          <div key={i} className="glass-panel rounded-2xl p-6 relative overflow-hidden group transition-all duration-300">
            <h3 className={cn("text-3xl font-bold mb-2", stat.valueColor)}>{stat.value}</h3>
            <p className="text-sm font-medium text-gray-500">{stat.title}</p>
          </div>
        ))}
      </div>

      <div className="glass-panel rounded-3xl overflow-hidden flex flex-col border border-white/50 shadow-xl shadow-violet-900/5">
        <div className="p-6 border-b border-white/40 bg-white/40 flex flex-col md:flex-row gap-6 items-end">
          <div className="flex-1 w-full">
            <label className="flex items-center gap-2 text-xs font-bold text-gray-500 uppercase tracking-widest mb-2.5 ml-1">
              <Search size={14} className="text-violet-500" />
              Quick Search
            </label>
            <div className="relative group">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 group-focus-within:text-violet-500 transition-colors" />
              <input
                type="text"
                placeholder="Search name, ID, or department..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="block w-full pl-11 pr-4 py-3 border border-gray-200/80 rounded-2xl bg-white/80 text-sm focus:ring-4 focus:ring-violet-500/10 focus:border-violet-500 transition-all shadow-sm"
              />
            </div>
          </div>

          <div className="w-full md:w-64">
            <label className="flex items-center gap-2 text-xs font-bold text-gray-500 uppercase tracking-widest mb-2.5 ml-1">
              <Plus size={14} className="text-violet-500" />
              Department
            </label>
            <div className="relative">
              <select
                value={departmentFilter}
                onChange={(e) => setDepartmentFilter(e.target.value)}
                className="block w-full px-4 py-3 border border-gray-200/80 rounded-2xl bg-white/80 text-sm appearance-none cursor-pointer focus:ring-4 focus:ring-violet-500/10 focus:border-violet-500 transition-all shadow-sm pr-10"
              >
                {departments.map(dept => (
                  <option key={dept} value={dept}>{dept}</option>
                ))}
              </select>
              <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400">
                <ChevronLeft className="-rotate-90" size={16} />
              </div>
            </div>
          </div>

          <div className="w-full md:w-48">
            <label className="flex items-center gap-2 text-xs font-bold text-gray-500 uppercase tracking-widest mb-2.5 ml-1">
              <Power size={14} className="text-violet-500" />
              Status
            </label>
            <div className="relative">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="block w-full px-4 py-3 border border-gray-200/80 rounded-2xl bg-white/80 text-sm appearance-none cursor-pointer focus:ring-4 focus:ring-violet-500/10 focus:border-violet-500 transition-all shadow-sm pr-10"
              >
                <option value="All">All Status</option>
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
              <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400">
                <ChevronLeft className="-rotate-90" size={16} />
              </div>
            </div>
          </div>

          <div className="w-full md:w-48">
            <label className="flex items-center gap-2 text-xs font-bold text-gray-500 uppercase tracking-widest mb-2.5 ml-1">
              <Shield size={14} className="text-violet-500" />
              Role
            </label>
            <div className="relative">
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className="block w-full px-4 py-3 border border-gray-200/80 rounded-2xl bg-white/80 text-sm appearance-none cursor-pointer focus:ring-4 focus:ring-violet-500/10 focus:border-violet-500 transition-all shadow-sm pr-10"
              >
                <option value="All">All Roles</option>
                <option value="Admin">Admin</option>
                <option value="Manager">Manager</option>
                <option value="Employee">Employee</option>
              </select>
              <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400">
                <ChevronLeft className="-rotate-90" size={16} />
              </div>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto scrollbar-hide">
          <table className="w-full text-left border-separate border-spacing-0 min-w-[1000px]">
            <thead>
              <tr className="bg-white/40 border-b border-white/40">
                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider w-16">S.No</th>
                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Employee</th>
                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Role</th>
                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Contact</th>
                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Join Date</th>
                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">DOB</th>
                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Salary</th>
                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Leave Bal</th>
                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Manager</th>
                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/40 bg-white/10">
              {loading && employeesData.length === 0 ? (
                <tr>
                  <td colSpan="10" className="px-6 py-4">
                    <TableSkeleton rows={8} cols={10} />
                  </td>
                </tr>
              ) : paginatedData.length === 0 ? (
                <tr><td colSpan="10" className="px-6 py-10 text-center text-gray-500">No data found</td></tr>
              ) : (
                paginatedData.map((emp, idx) => (
                  <tr key={emp.id} className="hover:bg-white/30 transition-colors">
                    <td className="px-6 py-4 text-sm font-bold text-gray-400">
                      {idx + 1}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="h-9 w-9 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold">
                          <User size={16} />
                        </div>
                        <div className="flex flex-col">
                          <p className="text-sm font-bold text-gray-900">{emp.name}</p>
                          <p className="text-[11px] text-gray-500 font-medium">{emp.empId || emp.emp_id}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2 text-sm text-gray-700 font-medium">
                        <Briefcase size={14} className="text-gray-400" />
                        {emp.role}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col text-xs">
                        <p className="font-bold text-gray-700">{emp.email}</p>
                        <p className="text-gray-500">{emp.phone}</p>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      {emp.joiningDate || emp.joining_date ? new Date(emp.joiningDate || emp.joining_date).toLocaleDateString() : "N/A"}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500">
                      {emp.dob ? new Date(emp.dob).toLocaleDateString() : "N/A"}
                    </td>
                    <td className="px-6 py-4 text-sm font-bold text-violet-600">
                      ₹{(emp.baseSalary || emp.base_salary || 0).toLocaleString()}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-1.5">
                        <span className={cn(
                          "px-2.5 py-1 rounded-lg text-xs font-black shadow-sm border",
                          (emp.paidLeaveBalance > 0)
                            ? "bg-emerald-50 text-emerald-700 border-emerald-100"
                            : "bg-gray-50 text-gray-400 border-gray-100"
                        )}>
                          {emp.paidLeaveBalance || 0} {emp.paidLeaveBalance === 1 ? 'Day' : 'Days'}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2 text-sm text-gray-700 font-medium">
                        <User size={14} className="text-violet-400" />
                        {allManagersList?.find(m => m.id === (emp.managerId || emp.manager_id))?.name || "None"}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={cn(
                        "px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase border",
                        emp.status === 'Active' ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-rose-50 text-rose-700 border-rose-200"
                      )}>{emp.status}</span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-1">
                        <button onClick={() => { setEmployeeToEdit(emp); setIsAddModalOpen(true); }} className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg"><Edit size={14} /></button>
                        <button onClick={() => handleToggleStatus(emp)} className={cn("p-1.5 rounded-lg", emp.status === 'Active' ? "text-rose-600 hover:bg-rose-50" : "text-emerald-600 hover:bg-emerald-50")}><Power size={14} /></button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>


      </div>

      <AddEmployeeModal
        key={isAddModalOpen ? (employeeToEdit?.id || 'new') : 'closed'}
        isOpen={isAddModalOpen}
        employeeToEdit={employeeToEdit}
        onClose={() => { setIsAddModalOpen(false); setEmployeeToEdit(null); }}
      />
    </div>
  );
}
