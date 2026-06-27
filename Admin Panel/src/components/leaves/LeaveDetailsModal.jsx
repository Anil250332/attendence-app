import { X, Check, RotateCcw } from "lucide-react";
import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { updateLeaveStatus } from "../../redux/slices/leaveSlice";
import { cn } from "../../lib/utils";

export default function LeaveDetailsModal({ request, onClose }) {
  const dispatch = useDispatch();
  const { loading } = useSelector((state) => state.leaves);
  const [rejectionReason, setRejectionReason] = useState("");

  if (!request) return null;

  const handleStatusUpdate = async (status) => {
    const result = await dispatch(updateLeaveStatus({ 
      id: request.id, 
      status, 
      rejectionReason: status === 'Rejected' ? rejectionReason : undefined 
    }));
    if (!result.error) {
      onClose();
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case "Approved":
        return <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">Approved</span>;
      case "Pending":
        return <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">Pending</span>;
      case "Rejected":
        return <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200">Rejected</span>;
      case "Not Promoted":
        return <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-500 border border-slate-200">Not Promoted</span>;
      default:
        return <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-gray-50 text-gray-700 border border-gray-200">{status}</span>;
    }
  };

  return (
    <div className="fixed inset-0 z-[999] flex items-start justify-center p-4 sm:p-6 pt-24 overflow-y-auto">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-gray-900/60 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      ></div>
      
      {/* Modal */}
      <div className="bg-white/95 backdrop-blur-xl border border-white rounded-[2rem] w-full max-w-2xl relative z-10 shadow-2xl shadow-violet-900/20 overflow-hidden flex flex-col max-h-[95vh] sm:max-h-[90vh] transform transition-all">
        {/* Header */}
        <div className="p-6 border-b border-gray-100/50 flex items-start justify-between bg-white/50">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Leave Request Details</h2>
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
          
          {/* Details Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <p className="text-xs font-semibold text-gray-500 mb-1">Employee Name</p>
              <p className="text-sm font-bold text-gray-900">{request.employeeName}</p>
            </div>
            <div>
              <p className="text-xs font-semibold text-gray-500 mb-1">Employee ID</p>
              <p className="text-sm font-bold text-gray-900">{request.empId}</p>
            </div>
            
            <div>
              <p className="text-xs font-semibold text-gray-500 mb-1">Leave Type</p>
              <p className="text-sm font-bold text-gray-900">{request.type}</p>
            </div>
            <div>
              <p className="text-xs font-semibold text-gray-500 mb-1">Number of Days</p>
              <p className="text-sm font-bold text-gray-900">{request.totalDays} {request.totalDays === 1 ? 'day' : 'days'}</p>
            </div>

            <div>
              <p className="text-xs font-semibold text-gray-500 mb-1">Start Date</p>
              <p className="text-sm font-bold text-gray-900">{new Date(request.startDate).toLocaleDateString()}</p>
            </div>
            <div>
              <p className="text-xs font-semibold text-gray-500 mb-1">End Date</p>
              <p className="text-sm font-bold text-gray-900">{new Date(request.endDate).toLocaleDateString()}</p>
            </div>
          </div>

          {/* Reason */}
          <div>
            <p className="text-xs font-semibold text-gray-500 mb-2">Reason</p>
            <div className="bg-gray-50/80 border border-gray-100 rounded-xl p-4 shadow-inner">
              <p className="text-sm text-gray-800 font-medium">{request.reason}</p>
            </div>
          </div>

          {/* Approvals */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <p className="text-xs font-semibold text-gray-500 mb-2">Manager Approval</p>
              {getStatusBadge(request.managerStatus)}
            </div>
            <div>
              <p className="text-xs font-semibold text-gray-500 mb-2">Admin Approval</p>
              {request.managerStatus === 'Rejected' ? getStatusBadge("Not Promoted") : getStatusBadge(request.adminStatus)}
            </div>
          </div>

          {/* Rejection Reason Textarea (Only if Admin can actually take action) */}
          {request.managerStatus === 'Approved' && request.adminStatus === 'Pending' && (
            <div>
              <p className="text-xs font-semibold text-gray-500 mb-2">Rejection Reason (if rejecting)</p>
              <textarea 
                rows="3"
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="Provide reason for rejection..."
                className="w-full border border-gray-200/60 rounded-xl px-4 py-3 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-violet-500 bg-white/50 shadow-sm resize-none"
              ></textarea>
            </div>
          )}

          {/* Show Rejection Reason if it exists, or if Manager Rejected */}
          {(request.rejectionReason || request.managerStatus === 'Rejected' || request.adminStatus === 'Rejected') && (
            <div>
              <p className="text-xs font-semibold text-gray-500 mb-2">
                {request.managerStatus === 'Rejected' ? "Manager's Rejection Reason" : "Admin Rejection Reason"}
              </p>
              <div className={cn(
                "rounded-xl p-4 shadow-inner text-sm font-medium",
                request.rejectionReason ? "bg-rose-50 border border-rose-100 text-rose-700" : "bg-gray-50 border border-gray-100 text-gray-500 italic"
              )}>
                {request.rejectionReason || "No rejection reason provided."}
              </div>
            </div>
          )}

        </div>

        {/* Footer */}
        <div className="p-6 border-t border-gray-100/50 bg-white/50 flex flex-col sm:flex-row gap-3">
          {request.managerStatus === 'Approved' ? (
            request.adminStatus === 'Pending' ? (
              <>
                <button 
                  onClick={() => handleStatusUpdate('Approved')}
                  disabled={loading}
                  className="flex-1 px-4 py-3 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl font-bold shadow-md shadow-emerald-500/20 transition-all flex items-center justify-center gap-2 disabled:opacity-70"
                >
                  <Check size={18} />
                  Approve
                </button>
                <button 
                  onClick={() => handleStatusUpdate('Rejected')}
                  disabled={loading || !rejectionReason.trim()}
                  className="flex-1 px-4 py-3 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-bold shadow-md shadow-rose-600/20 transition-all flex items-center justify-center gap-2 disabled:opacity-70"
                >
                  <X size={18} />
                  Reject
                </button>
              </>
            ) : (
              <button 
                onClick={() => handleStatusUpdate('Pending')}
                disabled={loading}
                className="flex-1 px-4 py-3 bg-amber-500 hover:bg-amber-600 text-white rounded-xl font-bold shadow-md shadow-amber-500/20 transition-all flex items-center justify-center gap-2 disabled:opacity-70"
              >
                <RotateCcw size={18} />
                Reset to Pending
              </button>
            )
          ) : (
            <div className="flex-1 bg-gray-50 border border-gray-100 rounded-xl px-4 py-3 flex items-center justify-center gap-2">
              <p className="text-sm font-semibold text-gray-500 italic">
                {request.managerStatus === 'Rejected' 
                  ? "Action Disabled: Request rejected by Manager" 
                  : "Action Disabled: Waiting for Manager's Approval"}
              </p>
            </div>
          )}
          <button 
            onClick={onClose}
            className="px-6 py-3 border border-gray-200/80 bg-white/80 text-gray-700 rounded-xl font-bold hover:bg-white transition-colors shadow-sm"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
