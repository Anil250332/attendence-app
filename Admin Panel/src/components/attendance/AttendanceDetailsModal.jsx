import { X, Image as ImageIcon } from "lucide-react";
import { cn } from "../../lib/utils";
import { ATTENDANCE_UPLOADS_URL } from "../../config/env";

export default function AttendanceDetailsModal({ attendance, onClose, onEditClick }) {
  if (!attendance) return null;

  const renderPhoto = (photo, time, label) => (
    <div className="flex-1">
      <p className="text-sm font-semibold text-gray-700 mb-2">{label}</p>
      <div className="h-48 bg-gray-50/50 border border-gray-200/60 rounded-2xl flex flex-col items-center justify-center text-gray-400 shadow-inner overflow-hidden relative group">
        {photo ? (
          <img 
            src={`${ATTENDANCE_UPLOADS_URL}${photo}`} 
            alt={label} 
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            onError={(e) => {
              e.target.src = "https://via.placeholder.com/400x300?text=Photo+Not+Found";
            }}
          />
        ) : (
          <>
            <ImageIcon size={32} className="mb-2 opacity-50" />
            <span className="text-sm font-medium">No photo available</span>
          </>
        )}
      </div>
      <p className="text-xs text-gray-500 mt-2 font-medium flex justify-between">
        <span>Time: {time || "--:--"}</span>
      </p>
    </div>
  );

  return (
    <div className="fixed inset-0 z-[100] flex items-start justify-center p-4 sm:p-6 pt-24 overflow-y-auto">
      <div 
        className="absolute inset-0 bg-gray-900/60 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      ></div>
      
      <div className="bg-white/95 backdrop-blur-xl border border-white rounded-[2rem] w-full max-w-2xl relative z-10 shadow-2xl shadow-violet-900/20 overflow-hidden flex flex-col max-h-[95vh] sm:max-h-[90vh] transform transition-all">
        {/* Header */}
        <div className="p-6 border-b border-gray-100/50 flex items-start justify-between bg-white/50">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Attendance Details</h2>
            <p className="text-sm text-gray-500 mt-1">{attendance.employeeName} - {attendance.empId}</p>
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
          {/* Photos */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {renderPhoto(attendance.checkInPhoto, attendance.checkIn, "Check-in Photo")}
            {renderPhoto(attendance.checkOutPhoto, attendance.checkOut, "Check-out Photo")}
          </div>

          {/* Details Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="bg-white/60 rounded-2xl p-4 border border-gray-100 shadow-sm">
              <p className="text-xs text-gray-500 font-semibold mb-1">Date</p>
              <p className="text-sm font-bold text-gray-900">{new Date(attendance.date).toLocaleDateString()}</p>
            </div>
            <div className="bg-white/60 rounded-2xl p-4 border border-gray-100 shadow-sm flex flex-col justify-center">
              <p className="text-xs text-gray-500 font-semibold mb-1">Status</p>
              <div>
                <span className={cn(
                  "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border",
                  attendance.status === 'Present' ? "bg-emerald-50 text-emerald-700 border-emerald-200" :
                  attendance.status === 'Late' ? "bg-amber-50 text-amber-700 border-amber-200" :
                  attendance.status === 'UnapprovedLeave' ? "bg-red-50 text-red-700 border-red-200" :
                  "bg-rose-50 text-rose-700 border-rose-200"
                )}>
                  {attendance.status}
                </span>
              </div>
            </div>
            <div className="bg-white/60 rounded-2xl p-4 border border-gray-100 shadow-sm">
              <p className="text-xs text-gray-500 font-semibold mb-1">Entry Type</p>
              <p className="text-sm font-bold text-gray-900">{attendance.isManualEntry ? "Manual" : "System"}</p>
            </div>
            <div className="bg-white/60 rounded-2xl p-4 border border-gray-100 shadow-sm">
              <p className="text-xs text-gray-500 font-semibold mb-1">Emp ID</p>
              <p className="text-sm font-bold text-gray-900">{attendance.empId}</p>
            </div>
          </div>

          {/* Locations */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
             {attendance.checkInLocation && (
               <div className="bg-gray-50/50 rounded-xl p-3 border border-gray-100">
                 <p className="text-[10px] font-bold text-gray-400 uppercase mb-1">Check-in Location</p>
                 <a 
                   href={`https://www.google.com/maps?q=${attendance.checkInLocation}`} 
                   target="_blank" 
                   rel="noreferrer"
                   className="text-xs text-violet-600 font-semibold hover:underline flex items-center gap-1"
                 >
                   View on Map
                 </a>
               </div>
             )}
             {attendance.checkOutLocation && (
               <div className="bg-gray-50/50 rounded-xl p-3 border border-gray-100">
                 <p className="text-[10px] font-bold text-gray-400 uppercase mb-1">Check-out Location</p>
                 <a 
                   href={`https://www.google.com/maps?q=${attendance.checkOutLocation}`} 
                   target="_blank" 
                   rel="noreferrer"
                   className="text-xs text-violet-600 font-semibold hover:underline flex items-center gap-1"
                 >
                   View on Map
                 </a>
               </div>
             )}
          </div>

          {/* Manual Reason */}
          {!!attendance.isManualEntry && (
            <div className="bg-amber-50/50 border border-amber-100 rounded-2xl p-4 shadow-inner">
              <p className="text-xs font-semibold text-amber-700 mb-1">Manual Entry Reason</p>
              <p className="text-sm text-amber-900 font-medium italic">{attendance.manualEntryReason || "No reason provided."}</p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-gray-100/50 bg-white/50 flex gap-3">
          <button 
            onClick={() => onEditClick(attendance)}
            className="flex-1 px-4 py-3 bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:from-violet-700 hover:to-fuchsia-700 text-white rounded-xl font-bold shadow-md shadow-violet-500/20 transition-all"
          >
            Edit Attendance
          </button>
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
