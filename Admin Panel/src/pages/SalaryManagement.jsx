import { useState, useEffect } from "react";
import { ChevronLeft, ChevronRight, Calendar, FileText, IndianRupee, Eye, FileOutput } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { fetchSalaries, processSalary } from "../redux/slices/salarySlice";
import { cn } from "../lib/utils";
import SalaryBreakdownModal from "../components/salary/SalaryBreakdownModal";
import dayjs from "dayjs";
import ErrorBanner from "../components/common/ErrorBanner";

export default function SalaryManagement() {
  const dispatch = useDispatch();
  const { list: salaryData, loading, error } = useSelector((state) => state.salaries);
  const [filter, setFilter] = useState("All");
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [currentDate, setCurrentDate] = useState(dayjs());

  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Check if selected month is the currently running month
  const isCurrentMonth = currentDate.month() === dayjs().month() && currentDate.year() === dayjs().year();

  useEffect(() => {
    dispatch(fetchSalaries({
      month: currentDate.month() + 1,
      year: currentDate.year(),
    }));
    setCurrentPage(1);
  }, [dispatch, currentDate]);

  // Reset page when filter changes
  useEffect(() => {
    setCurrentPage(1);
  }, [filter]);

  // Filter data on frontend based on filter state
  const filteredData = filter === "All"
    ? salaryData
    : salaryData.filter(s => s.status === filter);

  // Pagination logic
  const totalPages = Math.ceil(filteredData.length / itemsPerPage);
  const paginatedData = filteredData.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const totalPayout = salaryData.reduce((acc, curr) => acc + Number(curr.finalSalary || 0), 0);
  const totalDeductions = salaryData.reduce((acc, curr) => acc + Number(curr.deductions || 0), 0);
  const pendingCount = salaryData.filter(s => s.status === 'Pending').length;

  const getStatusBadge = (status) => {
    switch (status) {
      case "Pending":
        return <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">Pending</span>;
      case "Paid":
        return <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">Paid</span>;
      default:
        return <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-gray-50 text-gray-700 border border-gray-200">{status}</span>;
    }
  };

  // Determine column count for colspan
  const colCount = isCurrentMonth ? 10 : 13;

  return (
    <div className="pb-8 space-y-6">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Salary & Payroll Management</h2>
          <p className="text-gray-500 mt-1">Monthly salary calculation and payslip generation</p>
        </div>
        <div className="flex gap-3">
          {!isCurrentMonth && (
            <button
              onClick={() => dispatch(processSalary({ month: currentDate.month() + 1, year: currentDate.year() }))}
              className="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2.5 rounded-xl text-sm font-semibold shadow-md shadow-emerald-500/20 transition-all flex items-center gap-2"
            >
              <FileOutput size={18} />
              Process All Salaries
            </button>
          )}
        </div>
      </div>

      <ErrorBanner
        title="Failed to load salary data"
        message={error}
        onRetry={() => {
          dispatch(fetchSalaries({
            month: currentDate.month() + 1,
            year: currentDate.year(),
          }));
        }}
      />

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-blue-600 rounded-2xl p-6 flex flex-col justify-center text-white shadow-lg shadow-blue-600/20 relative overflow-hidden">
          <div className="flex items-center gap-2 mb-1 z-10">
            <IndianRupee size={28} className="opacity-90" />
            <h3 className="text-3xl font-bold">{isCurrentMonth ? "—" : totalPayout.toLocaleString('en-IN')}</h3>
          </div>
          <p className="text-sm font-medium text-blue-100 z-10">Total Payout</p>
          <div className="absolute -bottom-4 -right-4 w-32 h-32 rounded-full bg-white/10 blur-2xl pointer-events-none"></div>
        </div>

        <div className="glass-panel rounded-2xl p-6 flex flex-col justify-center">
          <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Employees</p>
          <h3 className="text-3xl font-bold text-gray-900">{salaryData.length}</h3>
        </div>

        <div className="glass-panel rounded-2xl p-6 flex flex-col justify-center">
          <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Total Deductions</p>
          <h3 className="text-3xl font-bold text-rose-600">{isCurrentMonth ? "—" : `₹${totalDeductions.toLocaleString('en-IN')}`}</h3>
        </div>

        <div className="glass-panel rounded-2xl p-6 flex flex-col justify-center">
          <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Pending</p>
          <h3 className="text-3xl font-bold text-amber-500">{pendingCount}</h3>
        </div>
      </div>

      {/* Filters Bar + Month Selector */}
      <div className="glass-panel rounded-2xl p-4 flex items-center justify-between gap-4 overflow-x-auto">
        {/* Left: Status Filters */}
        <div className="flex items-center gap-4">
          <span className="text-sm font-semibold text-gray-700 whitespace-nowrap">Filter by Status:</span>
          <div className="flex gap-2">
            {["All", "Pending", "Paid"].map((status) => (
              <button
                key={status}
                onClick={() => setFilter(status)}
                className={cn(
                  "px-4 py-2 rounded-xl text-sm font-semibold transition-all shadow-sm whitespace-nowrap",
                  filter === status
                    ? "bg-blue-600 text-white shadow-blue-500/20"
                    : "bg-white/60 text-gray-700 hover:bg-white border border-gray-200/60"
                )}
              >
                {status}
              </button>
            ))}
          </div>
        </div>

        {/* Right: Month Navigation */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setCurrentDate(currentDate.subtract(1, 'month'))}
            className="p-2 text-gray-400 hover:text-gray-900 hover:bg-white/50 rounded-lg transition-colors"
          >
            <ChevronLeft size={20} />
          </button>
          <div className="flex items-center gap-2 text-gray-900 font-bold text-sm whitespace-nowrap">
            <Calendar size={16} className="text-blue-500" />
            {currentDate.format('MMM YYYY')}
          </div>
          <button
            onClick={() => setCurrentDate(currentDate.add(1, 'month'))}
            className="p-2 text-gray-400 hover:text-gray-900 hover:bg-white/50 rounded-lg transition-colors"
          >
            <ChevronRight size={20} />
          </button>
        </div>
      </div>

      {/* Running Month Badge */}
      {isCurrentMonth && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 flex items-center gap-3">
          <div className="w-2 h-2 rounded-full bg-amber-500 animate-pulse"></div>
          <p className="text-sm font-medium text-amber-800">
            This is the <strong>running month</strong>. Salary will be calculated once the month ends. Currently showing live attendance data only.
          </p>
        </div>
      )}

      {/* Main Table Container */}
      <div className="glass-panel rounded-3xl overflow-hidden flex flex-col">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-max">
            <thead>
              <tr className="bg-white/40 border-b border-white/40">
                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Employee</th>
                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Base Salary</th>
                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Days</th>
                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider text-center">Paid Days</th>
                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider text-center">WFH</th>
                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider text-center">Late</th>
                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider text-center">Total Leave</th>
                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider text-center">Paid Leave</th>
                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider text-center">Unpaid Leave</th>
                {!isCurrentMonth && (
                  <>
                    <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Deductions</th>
                    <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Final Salary</th>
                    <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Status</th>
                  </>
                )}
                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/40 bg-white/10">
              {loading ? (
                <tr>
                  <td colSpan={colCount} className="px-6 py-10 text-center">
                    <div className="flex justify-center items-center gap-3">
                      <div className="w-5 h-5 border-2 border-blue-500/30 border-t-blue-500 rounded-full animate-spin"></div>
                      <span className="text-sm font-medium text-gray-500">Loading salary data...</span>
                    </div>
                  </td>
                </tr>
              ) : paginatedData.length === 0 ? (
                <tr>
                  <td colSpan={colCount} className="px-6 py-10 text-center">
                    <p className="text-sm font-medium text-gray-500">No salary records found for this period.</p>
                  </td>
                </tr>
              ) : (
                paginatedData.map((emp) => (
                  <tr key={emp.id} className="hover:bg-white/30 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex flex-col">
                        <p className="text-sm font-bold text-gray-900">{emp.employeeName}</p>
                        <p className="text-xs text-gray-500 font-medium">{emp.empId}</p>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-gray-900">
                      ₹{Number(emp.baseSalary).toLocaleString('en-IN')}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-700">
                      {currentDate.daysInMonth()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-center">
                      <span className="inline-flex items-center justify-center min-w-[32px] h-8 rounded-lg bg-emerald-50 text-emerald-600 font-bold text-xs border border-emerald-100">
                        {emp.totalPresent}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-center">
                      <span className="inline-flex items-center justify-center min-w-[32px] h-8 rounded-lg bg-blue-50 text-blue-600 font-bold text-xs border border-blue-100">
                        {emp.totalWfh || 0}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-center">
                      <span className="inline-flex items-center justify-center min-w-[32px] h-8 rounded-lg bg-amber-50 text-amber-600 font-bold text-xs border border-amber-100">
                        {emp.totalLate || 0}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-center">
                      <span className="inline-flex items-center justify-center min-w-[32px] h-8 rounded-lg bg-indigo-50 text-indigo-600 font-bold text-xs border border-indigo-100">
                        {emp.totalLeaves || 0}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-center">
                      <span className="inline-flex items-center justify-center min-w-[32px] h-8 rounded-lg bg-teal-50 text-teal-600 font-bold text-xs border border-teal-100">
                        {emp.totalLeaves > 0 ? 1 : 0}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-center">
                      <span className="inline-flex items-center justify-center min-w-[32px] h-8 rounded-lg bg-rose-50 text-rose-600 font-bold text-xs border border-rose-100">
                        {emp.totalLeaves > 1 ? emp.totalLeaves - 1 : 0}
                      </span>
                    </td>
                    {!isCurrentMonth && (
                      <>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-rose-600">
                          -₹{Number(emp.deductions || 0).toLocaleString('en-IN')}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-blue-600">
                          ₹{Number(emp.finalSalary || 0).toLocaleString('en-IN')}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          {getStatusBadge(emp.status)}
                        </td>
                      </>
                    )}
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-3">
                        <button
                          onClick={() => setSelectedEmployee(emp)}
                          className="text-blue-600 hover:bg-blue-50 transition-colors p-1.5 rounded-lg inline-flex items-center justify-center"
                          title="View Breakdown"
                        >
                          <Eye size={18} />
                        </button>
                        {!isCurrentMonth && (
                          <button
                            onClick={() => dispatch(processSalary({ employeeId: emp.employeeId, month: currentDate.month() + 1, year: currentDate.year() }))}
                            className="text-emerald-600 hover:bg-emerald-50 transition-colors p-1.5 rounded-lg inline-flex items-center justify-center"
                            title="Process Salary"
                          >
                            <FileOutput size={18} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Controls */}
        {totalPages > 1 && (
          <div className="p-4 border-t border-white/40 bg-white/30 flex items-center justify-between">
            <p className="text-xs text-gray-500 font-medium">
              Showing {(currentPage - 1) * itemsPerPage + 1} to {Math.min(currentPage * itemsPerPage, filteredData.length)} of {filteredData.length}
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
                    currentPage === i+1 ? "bg-violet-600 text-white" : "hover:bg-white text-gray-600"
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

      <SalaryBreakdownModal
        employee={selectedEmployee}
        onClose={() => setSelectedEmployee(null)}
      />
    </div>
  );
}
