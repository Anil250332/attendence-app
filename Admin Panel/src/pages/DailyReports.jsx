import { useEffect, useState } from "react";
import { Calendar, Eye, FileText, Loader2, Search, X } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import ErrorBanner from "../components/common/ErrorBanner";
import { clearDailyReportDetails, fetchDailyReportDetails, fetchDailyReports } from "../redux/slices/dailyReportSlice";

const today = new Date().toISOString().slice(0, 10);

export default function DailyReports() {
  const dispatch = useDispatch();
  const { reports, selectedReport, pagination, loading, error } = useSelector((state) => state.dailyReports);
  const [filters, setFilters] = useState({
    date: today,
    status: "",
    search: "",
  });

  useEffect(() => {
    dispatch(fetchDailyReports({ ...filters, limit: 50 }));
  }, [dispatch, filters]);

  const handleView = (report) => {
    dispatch(fetchDailyReportDetails(report.id));
  };

  const closeDetails = () => {
    dispatch(clearDailyReportDetails());
  };

  return (
    <div className="pb-8 space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-extrabold text-gray-900 tracking-tight">Daily Reports</h2>
          <p className="text-gray-500 mt-1">Read-only view of employee daily work reports</p>
        </div>
        <div className="flex items-center gap-2 text-sm font-semibold text-gray-500 bg-white border border-gray-100 rounded-xl px-4 py-2">
          <FileText size={18} className="text-violet-500" />
          {pagination?.total || reports.length} reports
        </div>
      </div>

      <div className="bg-white border border-gray-100 rounded-2xl p-4 shadow-sm">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <label className="relative">
            <Calendar size={17} className="absolute left-3 top-3 text-gray-400" />
            <input
              type="date"
              value={filters.date}
              onChange={(e) => setFilters((prev) => ({ ...prev, date: e.target.value }))}
              className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-gray-200 text-sm font-semibold outline-none focus:ring-2 focus:ring-violet-500"
            />
          </label>
          <select
            value={filters.status}
            onChange={(e) => setFilters((prev) => ({ ...prev, status: e.target.value }))}
            className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm font-semibold outline-none focus:ring-2 focus:ring-violet-500"
          >
            <option value="">All Status</option>
            <option value="Submitted">Submitted</option>
            <option value="Seen">Seen</option>
          </select>
          <label className="relative">
            <Search size={17} className="absolute left-3 top-3 text-gray-400" />
            <input
              value={filters.search}
              onChange={(e) => setFilters((prev) => ({ ...prev, search: e.target.value }))}
              placeholder="Search employee, ID, department"
              className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-gray-200 text-sm font-semibold outline-none focus:ring-2 focus:ring-violet-500"
            />
          </label>
        </div>
      </div>

      <ErrorBanner
        title="Failed to load daily reports"
        message={error}
        onRetry={() => dispatch(fetchDailyReports({ ...filters, limit: 50 }))}
      />

      <div className="bg-white border border-gray-100 rounded-2xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-500">
              <tr>
                <th className="text-left px-5 py-4 font-bold">Date</th>
                <th className="text-left px-5 py-4 font-bold">Employee</th>
                <th className="text-left px-5 py-4 font-bold">Manager</th>
                <th className="text-left px-5 py-4 font-bold">Assigned Task</th>
                <th className="text-left px-5 py-4 font-bold">Status</th>
                <th className="text-right px-5 py-4 font-bold">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading && reports.length === 0 && (
                <tr>
                  <td colSpan="6" className="px-5 py-10 text-center text-gray-500">
                    <Loader2 className="inline animate-spin mr-2" size={18} />
                    Loading daily reports
                  </td>
                </tr>
              )}
              {!loading && reports.length === 0 && (
                <tr>
                  <td colSpan="6" className="px-5 py-10 text-center text-gray-400">
                    No daily reports found.
                  </td>
                </tr>
              )}
              {reports.map((report) => (
                <tr key={report.id} className="hover:bg-gray-50">
                  <td className="px-5 py-4 font-semibold text-gray-700">{report.reportDate}</td>
                  <td className="px-5 py-4">
                    <p className="font-bold text-gray-900">{report.employeeName}</p>
                    <p className="text-xs text-gray-500">{report.empId} | {report.department || "Department"}</p>
                  </td>
                  <td className="px-5 py-4 text-gray-600">{report.managerName || "-"}</td>
                  <td className="px-5 py-4 max-w-xs">
                    <p className="truncate font-semibold text-gray-700">{report.assignedTask}</p>
                  </td>
                  <td className="px-5 py-4">
                    <StatusBadge status={report.status} />
                  </td>
                  <td className="px-5 py-4 text-right">
                    <button
                      onClick={() => handleView(report)}
                      className="inline-flex items-center gap-2 px-3 py-2 rounded-lg text-violet-700 bg-violet-50 hover:bg-violet-100 font-bold"
                    >
                      <Eye size={16} />
                      View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {selectedReport && (
        <div className="fixed inset-0 z-50 bg-black/30 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100">
              <div>
                <h3 className="text-xl font-extrabold text-gray-900">Report Details</h3>
                <p className="text-sm text-gray-500">{selectedReport.employeeName} | {selectedReport.reportDate}</p>
              </div>
              <button onClick={closeDetails} className="p-2 rounded-lg hover:bg-gray-100">
                <X size={20} />
              </button>
            </div>
            <div className="p-6 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Detail label="Employee" value={`${selectedReport.employeeName} (${selectedReport.empId})`} />
                <Detail label="Manager" value={selectedReport.managerName || "N/A"} />
              </div>

              <div className="space-y-4">
                <div className="bg-indigo-50/50 p-4 rounded-xl border border-indigo-100">
                  <p className="text-xs font-bold text-indigo-600 uppercase tracking-widest mb-2 flex items-center gap-2">
                    <FileText size={14} /> Assigned Task
                  </p>
                  <p className="text-sm text-gray-800 font-semibold">{selectedReport.assignedTask}</p>
                </div>

                <div className="bg-emerald-50/50 p-4 rounded-xl border border-emerald-100">
                  <p className="text-xs font-bold text-emerald-600 uppercase tracking-widest mb-2 flex items-center gap-2">
                    <FileText size={14} /> Completed Work
                  </p>
                  <p className="text-sm text-gray-800 font-semibold">{selectedReport.completedWork}</p>
                </div>

                <div className="bg-rose-50/50 p-4 rounded-xl border border-rose-100">
                  <p className="text-xs font-bold text-rose-600 uppercase tracking-widest mb-2 flex items-center gap-2">
                    <FileText size={14} /> Pending Work
                  </p>
                  <p className="text-sm text-gray-800 font-semibold">{selectedReport.pendingWork || "None"}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t border-gray-100">
                <Detail label="Status" value={<StatusBadge status={selectedReport.status} />} />
                <Detail label="Submitted At" value={selectedReport.submittedAt ? new Date(selectedReport.submittedAt).toLocaleString() : "N/A"} />
                <Detail label="Seen At" value={selectedReport.seenAt ? new Date(selectedReport.seenAt).toLocaleString() : "Not Seen Yet"} />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function StatusBadge({ status }) {
  const seen = status === "Seen";
  return (
    <span className={`inline-flex px-2.5 py-1 rounded-full text-xs font-extrabold ${seen ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>
      {status}
    </span>
  );
}

function Detail({ label, value }) {
  return (
    <div>
      <p className="text-xs font-extrabold text-gray-400 uppercase tracking-wide mb-1">{label}</p>
      <p className="text-sm leading-6 text-gray-800 whitespace-pre-wrap">{value}</p>
    </div>
  );
}
