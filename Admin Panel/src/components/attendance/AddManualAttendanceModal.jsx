import { X, User, Calendar, FileText, Save, AlertCircle } from "lucide-react";
import { useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { addManualAttendance, addBulkManualAttendance } from "../../redux/slices/attendanceSlice";
import { fetchEmployees } from "../../redux/slices/employeeSlice";
import { cn } from "../../lib/utils";
import { useToast } from "../../context/ToastContext";

export default function AddManualAttendanceModal({ isOpen, onClose }) {
  const dispatch = useDispatch();
  const toast = useToast();
  const { list: employees } = useSelector((state) => state.employees);
  const { list: attendanceData, loading, error: submitError } = useSelector((state) => state.attendance);

  const [formData, setFormData] = useState({
    employeeId: "",
    date: new Date().toISOString().split('T')[0],
    checkIn: "",
    checkOut: "",
    status: "Present",
    manualEntryReason: ""
  });

  useEffect(() => {
    if (isOpen) {
      // Fetch all employees (large limit) so bulk marking works for everyone
      dispatch(fetchEmployees({ limit: 1000, status: 'Active' }));
    }
  }, [isOpen, dispatch]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.employeeId || !formData.date || !formData.manualEntryReason) {
      toast.warning("Please fill in all the mandatory fields.");
      return;
    }

    const submissionData = {
      ...formData,
      checkIn: formData.checkIn || null,
      checkOut: formData.checkOut || null
    };

    let result;
    if (formData.employeeId === 'all') {
      result = await dispatch(addBulkManualAttendance({ 
        ...submissionData, 
        employeeIds: employees.map(emp => emp.id) 
      }));
    } else {
      result = await dispatch(addManualAttendance(submissionData));
    }

    if (!result.error) {
      toast.success(formData.employeeId === 'all' 
        ? "Bulk attendance records created successfully!" 
        : "Manual attendance record added successfully!");
      
      setFormData({
        employeeId: "",
        date: new Date().toISOString().split('T')[0],
        checkIn: "",
        checkOut: "",
        status: "Present",
        manualEntryReason: ""
      });
      onClose();
    } else {
      toast.error(result.payload || "Failed to add attendance.");
    }
  };


  return (
    <div className="fixed inset-0 z-100 flex items-start justify-center p-4 sm:p-6 pt-24 overflow-y-auto">
      <div
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-md transition-opacity"
        onClick={onClose}
      ></div>

      <div className="bg-white rounded-[2.5rem] w-full max-w-2xl relative z-10 shadow-[0_0_50px_-12px_rgba(0,0,0,0.25)] overflow-hidden flex flex-col max-h-[90vh] transform transition-all border border-white">
        {/* Header */}
        <div className="p-8 border-b border-gray-100 flex items-start justify-between bg-white relative z-20">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Add Manual Attendance</h2>
            <p className="text-sm text-gray-500 mt-1">Create attendance record manually with justification</p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:bg-gray-100 hover:text-gray-900 p-2 rounded-xl transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Employee Select */}
            <div>
              <label className="flex items-center gap-2 text-sm font-semibold text-gray-700 mb-2">
                <User size={16} className="text-gray-400" />
                Select Employee *
              </label>
              <select
                required
                value={formData.employeeId}
                onChange={(e) => setFormData({ ...formData, employeeId: e.target.value })}
                className="w-full border border-gray-200/60 rounded-xl px-4 py-3 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-violet-500 bg-white/50 shadow-sm"
              >
                <option value="">Choose an employee...</option>
                <option value="all" className="font-bold text-violet-700">📋 All Employees</option>
                {employees.map(emp => (
                  <option key={emp.id} value={emp.id}>{emp.name} ({emp.empId})</option>
                ))}
              </select>
            </div>

            {/* Date */}
            <div>
              <label className="flex items-center gap-2 text-sm font-semibold text-gray-700 mb-2">
                <Calendar size={16} className="text-gray-400" />
                Date *
              </label>
              <input
                type="date"
                value={formData.date}
                onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                className="w-full border border-gray-200/60 rounded-xl px-4 py-3 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-violet-500 bg-white/50 shadow-sm"
              />
            </div>


            {/* Status */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Status *
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {["Present", "Absent", "WFH", "HalfDay", "Holiday", "Leave", "UnapprovedLeave"].map((opt) => {
                  const labelMap = { HalfDay: 'Half Day', UnapprovedLeave: 'Unapproved Leave' };
                  return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setFormData({ ...formData, status: opt })}
                    className={cn(
                      "py-3 px-3 rounded-xl text-sm font-semibold transition-all shadow-sm",
                      formData.status === opt
                        ? opt === 'UnapprovedLeave' 
                          ? "bg-linear-to-r from-red-600 to-orange-600 text-white shadow-md shadow-red-500/20"
                          : "bg-linear-to-r from-violet-600 to-fuchsia-600 text-white shadow-md shadow-violet-500/20"
                        : "bg-white/60 text-gray-700 hover:bg-white border border-gray-200/60"
                    )}
                  >
                    {labelMap[opt] || opt}
                  </button>
                  );
                })}
              </div>
            </div>

            {/* Reason */}
            <div>
              <label className="flex items-center gap-2 text-sm font-semibold text-gray-700 mb-2">
                <FileText size={16} className="text-gray-400" />
                Reason for Manual Entry *
              </label>
              <textarea
                required
                rows="3"
                value={formData.manualEntryReason}
                onChange={(e) => setFormData({ ...formData, manualEntryReason: e.target.value })}
                placeholder="Explain why this attendance is being added manually..."
                className="w-full border border-gray-200/60 rounded-xl px-4 py-3 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-violet-500 bg-white/50 shadow-sm resize-none"
              ></textarea>
            </div>

            {/* Modal Footer */}
            <div className="flex gap-3 pt-4">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 px-4 py-3 border border-gray-200/80 bg-white/80 text-gray-700 rounded-xl font-bold hover:bg-white transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="flex-1 px-4 py-3 bg-linear-to-r from-violet-600 to-fuchsia-600 text-white rounded-xl font-bold shadow-md shadow-violet-500/20 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <Save size={18} />
                {loading ? "Saving..." : "Save Record"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
