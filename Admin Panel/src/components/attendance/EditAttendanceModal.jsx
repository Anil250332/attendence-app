import { X, Clock, FileText, AlertCircle, Save } from "lucide-react";
import { useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { updateAttendance } from "../../redux/slices/attendanceSlice";
import { cn } from "../../lib/utils";
import { useToast } from "../../context/ToastContext";

export default function EditAttendanceModal({ attendance, onClose }) {
  const dispatch = useDispatch();
  const toast = useToast();
  const { loading, error: submitError } = useSelector((state) => state.attendance);

  const [formData, setFormData] = useState({
    checkIn: "",
    checkOut: "",
    status: "",
    manualEntryReason: ""
  });

  useEffect(() => {
    if (attendance) {
      setFormData({
        checkIn: attendance.checkIn || "",
        checkOut: attendance.checkOut || "",
        status: attendance.status || "Present",
        manualEntryReason: ""
      });
    }
  }, [attendance]);

  if (!attendance) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (formData.manualEntryReason.length < 20) {
      toast.warning("Justification reason is too short. Please be more descriptive.");
      return;
    }

    const submissionData = {
      ...formData,
      checkIn: formData.checkIn || null,
      checkOut: formData.checkOut || null
    };

    const result = await dispatch(updateAttendance({ 
      id: attendance.id, 
      data: submissionData 
    }));

    
    if (!result.error) {
      toast.success("Attendance record updated successfully!");
      onClose();
    } else {
      toast.error(result.payload || "Failed to update attendance.");
    }
  };

  const hasChanges = formData.status !== attendance.status || 
                     formData.checkIn !== attendance.checkIn || 
                     formData.checkOut !== attendance.checkOut;

  return (
    <div className="fixed inset-0 z-100 flex items-start justify-center p-4 sm:p-6 pt-24 overflow-y-auto">
      <div 
        className="absolute inset-0 bg-gray-900/60 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      ></div>
      
      <div className="bg-white/95 backdrop-blur-xl border border-white rounded-4xl w-full max-w-2xl relative z-10 shadow-2xl shadow-violet-900/20 overflow-hidden flex flex-col max-h-[95vh] sm:max-h-[90vh] transform transition-all">
        {/* Header */}
        <div className="p-6 border-b border-gray-100/50 flex items-start justify-between bg-white/50">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Edit Attendance Record</h2>
            <p className="text-sm text-gray-500 mt-1">{attendance.employeeName} ({attendance.empId})</p>
          </div>
          <button 
            onClick={onClose}
            className="text-gray-400 hover:bg-gray-100 hover:text-gray-900 p-2 rounded-xl transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-6">
          {/* Info Card */}
          <div className="bg-gray-50/50 border border-gray-200/60 rounded-2xl p-5 shadow-inner">
            <div className="grid grid-cols-2 gap-4 mb-4">
              <div>
                <p className="text-xs text-gray-500 font-semibold mb-1">Employee</p>
                <p className="text-sm font-bold text-gray-900">{attendance.employeeName}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500 font-semibold mb-1">Emp ID</p>
                <p className="text-sm font-bold text-gray-900">{attendance.empId}</p>
              </div>
            </div>
            <div>
              <p className="text-xs text-gray-500 font-semibold mb-1">Record Date</p>
              <p className="text-sm font-bold text-gray-900">{new Date(attendance.date).toDateString()}</p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Times Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className="flex items-center gap-2 text-sm font-semibold text-gray-700 mb-2">
                  <Clock size={16} className="text-gray-400" />
                  Check-in Time
                </label>
                <input 
                  type="time" 
                  value={formData.checkIn}
                  onChange={(e) => setFormData({...formData, checkIn: e.target.value})}
                  className="w-full border border-gray-200/60 rounded-xl px-4 py-3 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-violet-500 bg-white/50 shadow-sm"
                />
              </div>
              <div>
                <label className="flex items-center gap-2 text-sm font-semibold text-gray-700 mb-2">
                  <Clock size={16} className="text-gray-400" />
                  Check-out Time
                </label>
                <input 
                  type="time" 
                  value={formData.checkOut}
                  onChange={(e) => setFormData({...formData, checkOut: e.target.value})}
                  className="w-full border border-gray-200/60 rounded-xl px-4 py-3 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-violet-500 bg-white/50 shadow-sm"
                />
              </div>
            </div>

            {/* Status */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Update Status
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {["Present", "Absent", "WFH", "HalfDay", "Holiday", "Leave", "UnapprovedLeave"].map((opt) => {
                  const labelMap = { HalfDay: 'Half Day', UnapprovedLeave: 'Unapproved Leave' };
                  return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setFormData({...formData, status: opt})}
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
                Justification for Change *
              </label>
              <textarea 
                required
                rows="3"
                value={formData.manualEntryReason}
                onChange={(e) => setFormData({...formData, manualEntryReason: e.target.value})}
                placeholder="Minimum 20 characters required. Why is this being changed?"
                className="w-full border border-gray-200/60 rounded-xl px-4 py-3 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-violet-500 bg-white/50 shadow-sm resize-none"
              ></textarea>
              <p className={cn("text-[10px] mt-1 font-bold", formData.manualEntryReason.length < 20 ? "text-rose-500" : "text-emerald-600")}>
                {formData.manualEntryReason.length} / 20 characters minimum
              </p>
            </div>

            {/* Warning */}
            <div className="bg-rose-50/50 border border-rose-100 rounded-2xl p-4 flex gap-3">
              <AlertCircle className="text-rose-600 shrink-0" size={18} />
              <p className="text-[11px] font-medium text-rose-800">
                Warning: This modification will be permanently logged in the audit trail. All stakeholders will be notified of this administrative change.
              </p>
            </div>

            {/* Footer */}
            <div className="flex gap-3 pt-4">
              <button 
                type="button"
                onClick={onClose}
                className="flex-1 px-4 py-3 border border-gray-200/80 bg-white/80 text-gray-700 rounded-xl font-bold hover:bg-white transition-colors shadow-sm"
              >
                Cancel
              </button>
              <button 
                type="submit"
                disabled={formData.manualEntryReason.length < 20 || loading || !hasChanges}
                className="flex-2 px-4 py-3 bg-linear-to-r from-violet-600 to-fuchsia-600 text-white rounded-xl font-bold shadow-md shadow-violet-500/20 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <Save size={18} />
                {loading ? "Updating..." : "Save & Log Change"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
