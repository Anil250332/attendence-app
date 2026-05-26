import { useState } from "react";
import { X, Calendar, User, IndianRupee, Clock, Home, UserCheck, UserX, AlertCircle, ShieldAlert, BadgeCheck, Edit3 } from "lucide-react";
import { cn } from "../../lib/utils";
import { useDispatch } from "react-redux";
import { updateSalaryStatus } from "../../redux/slices/salarySlice";
import dayjs from "dayjs";

const SALARY_CYCLE_DAYS = 30;

export default function SalaryBreakdownModal({ employee, onClose }) {
  const dispatch = useDispatch();
  
  const [adjustmentReview, setAdjustmentReview] = useState(employee?.adjustmentReview || "");
  const [adjustmentAmount, setAdjustmentAmount] = useState(employee?.adjustmentAmount || employee?.finalSalary || 0);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!employee) return null;

  const currentMonthStr = dayjs().format('MM-YYYY');
  const modalMonthStr = dayjs(`${employee.year}-${employee.month}-01`).format('MM-YYYY');
  const isCurrentMonth = currentMonthStr === modalMonthStr;

  const handleUpdateStatus = async (newStatus) => {
    const confirmMsg = newStatus === 'Paid' 
      ? `Are you sure you want to mark salary for ${employee.employeeName} as PAID?`
      : `Are you sure you want to SAVE adjustments for ${employee.employeeName}?`;

    if (window.confirm(confirmMsg)) {
      setIsSubmitting(true);
      try {
        await dispatch(updateSalaryStatus({ 
          salaryId: employee.id, 
          employeeId: employee.employeeId,
          month: employee.month,
          year: employee.year,
          status: newStatus,
          adjustmentReview,
          adjustmentAmount: Number(adjustmentAmount)
        }));
        onClose();
      } finally {
        setIsSubmitting(false);
      }
    }
  };

  const baseSalary = Number(employee.baseSalary || 0);
  const oneDaySalary = baseSalary / SALARY_CYCLE_DAYS;

  // Working day counts
  const presentDays = (employee.presentDays || 0) + (employee.holidayDays || 0);
  const wfhDays = employee.wfhDays ?? employee.totalWfh ?? 0;
  const lateDays = employee.lateDays ?? employee.totalLate ?? 0;
  const halfDays = employee.halfDays ?? employee.totalHalfDays ?? 0;

  // Leave counts
  const unpaidLeaves = employee.unpaidLeaves || 0;
  const totalAbsent = employee.totalAbsent || 0;
  const paidLeaves = employee.paidLeaves || 0;
  const unapprovedLeaves = employee.unapprovedLeaves || 0;

  // Deductions
  const leaveDeduction = (unpaidLeaves + totalAbsent) * oneDaySalary;
  const halfDayDeduction = halfDays * 0.5 * oneDaySalary;
  const unapprovedDeduction = unapprovedLeaves * 2 * oneDaySalary;
  const totalDeduction = Number(employee.deductions || 0);

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 overflow-y-auto bg-slate-900/60 backdrop-blur-sm">
      <div className="bg-white rounded-3xl w-full max-w-lg relative shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Simple Header */}
        <div className="px-6 py-5 border-b border-gray-100 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-gray-900">Salary Details</h2>
            <p className="text-sm text-gray-500">{dayjs(`${employee.year}-${employee.month}-01`).format('MMMM YYYY')}</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full transition-colors text-gray-400 hover:text-gray-600">
            <X size={20} />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-6 overflow-y-auto space-y-6">
          
          {/* Employee Info Strip */}
          <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-2xl border border-slate-100">
            <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-600">
              <User size={20} />
            </div>
            <div>
              <p className="text-sm font-bold text-gray-900">{employee.employeeName}</p>
              <p className="text-xs text-gray-500 font-medium">{employee.empId} • {employee.isPaidLeaveEligible ? 'Paid Leave Benefit Active' : 'Basic Plan'}</p>
            </div>
          </div>

          {/* Quick Stats Grid */}
          <div className="grid grid-cols-2 gap-4">
            <div className="p-4 rounded-2xl border border-gray-100 bg-white">
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Base Salary</p>
              <p className="text-lg font-bold text-gray-900">₹{Math.round(baseSalary).toLocaleString('en-IN')}</p>
            </div>
            <div className="p-4 rounded-2xl border border-gray-100 bg-white">
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Per Day (Fixed 30)</p>
              <p className="text-lg font-bold text-gray-900">₹{Math.round(oneDaySalary).toLocaleString('en-IN')}</p>
            </div>
          </div>

          {/* Attendance Section */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest">Attendance Breakdown</h3>
            <div className="grid grid-cols-2 gap-2">
              <div className="flex justify-between items-center p-3 bg-emerald-50/50 rounded-xl border border-emerald-100">
                <span className="text-sm text-emerald-800 flex items-center gap-2"><UserCheck size={14} /> Present</span>
                <span className="font-bold text-emerald-700">{presentDays}</span>
              </div>
              <div className="flex justify-between items-center p-3 bg-blue-50/50 rounded-xl border border-blue-100">
                <span className="text-sm text-blue-800 flex items-center gap-2"><Home size={14} /> WFH</span>
                <span className="font-bold text-blue-700">{wfhDays}</span>
              </div>
              <div className="flex justify-between items-center p-3 bg-amber-50/50 rounded-xl border border-amber-100">
                <span className="text-sm text-amber-800 flex items-center gap-2"><Clock size={14} /> Late</span>
                <span className="font-bold text-amber-700">{lateDays}</span>
              </div>
              <div className="flex justify-between items-center p-3 bg-violet-50/50 rounded-xl border border-violet-100">
                <span className="text-sm text-violet-800 flex items-center gap-2"><AlertCircle size={14} /> Half Day</span>
                <span className="font-bold text-violet-700">{halfDays}</span>
              </div>
              <div className="flex justify-between items-center p-3 bg-rose-50/50 rounded-xl border border-rose-100">
                <span className="text-sm text-rose-800 flex items-center gap-2"><ShieldAlert size={14} className="text-red-500" /> Unapproved</span>
                <span className="font-bold text-red-700">{unapprovedLeaves}</span>
              </div>
            </div>
          </div>

          {/* Deduction Section */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest">Leaves & Deductions</h3>
            <div className="space-y-2">
              {/* Paid Leave Row */}
              <div className="flex justify-between items-center py-2 border-b border-gray-50">
                <span className="text-sm text-gray-600">Paid Leaves</span>
                <span className="text-sm font-bold text-teal-600">{paidLeaves}</span>
              </div>
              {/* Unpaid Leave Row */}
              <div className="flex justify-between items-center py-2 border-b border-gray-50">
                <div className="flex flex-col">
                  <span className="text-sm text-gray-600">Unpaid Leaves / Absents</span>
                  <span className="text-[10px] text-gray-400">{(unpaidLeaves + totalAbsent)} days × ₹{Math.round(oneDaySalary)}</span>
                </div>
                <span className="text-sm font-bold text-rose-600">-₹{Math.round(leaveDeduction).toLocaleString('en-IN')}</span>
              </div>
              {/* Half Day Row */}
              {halfDays > 0 && (
                <div className="flex justify-between items-center py-2 border-b border-gray-50">
                  <div className="flex flex-col">
                    <span className="text-sm text-gray-600">Half Day Penalty</span>
                    <span className="text-[10px] text-gray-400">{halfDays} × 0.5 × ₹{Math.round(oneDaySalary)}</span>
                  </div>
                  <span className="text-sm font-bold text-rose-600">-₹{Math.round(halfDayDeduction).toLocaleString('en-IN')}</span>
                </div>
              )}
              {/* Unapproved Row */}
              {unapprovedLeaves > 0 && (
                <div className="flex justify-between items-center py-2 border-b border-gray-50">
                  <div className="flex flex-col">
                    <span className="text-sm text-red-600 font-medium">Unapproved Leave</span>
                    <span className="text-[10px] text-gray-400">{unapprovedLeaves} × 2.0 × ₹{Math.round(oneDaySalary)}</span>
                  </div>
                  <span className="text-sm font-bold text-red-600">-₹{Math.round(unapprovedDeduction).toLocaleString('en-IN')}</span>
                </div>
              )}
            </div>
          </div>

          {/* Final Summary Card */}
          {!isCurrentMonth && (
            <div className="space-y-4">
              <div className="p-5 bg-slate-900 rounded-2xl text-white flex justify-between items-center shadow-lg">
                <div>
                  <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mb-1">Calculated Total</p>
                  <p className="text-xs text-slate-400">After ₹{Math.round(totalDeduction).toLocaleString()} deductions</p>
                </div>
                <p className="text-2xl font-bold tracking-tight">₹{Math.round(Number(employee.finalSalary)).toLocaleString('en-IN')}</p>
              </div>

              {/* Manual Adjustment Section */}
              {employee.status !== 'Paid' && (
                <div className="p-5 bg-blue-50/50 rounded-2xl border border-blue-100 space-y-4">
                  <div className="flex items-center gap-2 text-blue-800 font-bold text-xs uppercase tracking-wider">
                    <Edit3 size={14} /> Manual Adjustment (Optional)
                  </div>
                  
                  <div className="space-y-3">
                    <div>
                      <label className="text-[10px] font-bold text-gray-500 uppercase mb-1 block">Adjustment Reason / Review</label>
                      <input 
                        type="text"
                        value={adjustmentReview}
                        onChange={(e) => setAdjustmentReview(e.target.value)}
                        placeholder="e.g. Late coming adjusted, Special Bonus..."
                        className="w-full px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-gray-500 uppercase mb-1 block">Adjustment Amount (₹)</label>
                      <input 
                        type="number"
                        value={adjustmentAmount}
                        onChange={(e) => setAdjustmentAmount(e.target.value)}
                        placeholder="0"
                        className="w-full px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm font-bold text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Show adjustment note if exists */}
              {(adjustmentReview || employee.adjustmentReview || adjustmentAmount || employee.adjustmentAmount) && (
                <div className="p-4 bg-blue-50/50 rounded-xl border border-blue-100/50 text-xs text-blue-800">
                  <div className="flex justify-between items-center mb-2">
                    <span className="font-bold uppercase text-[10px] text-blue-500 block">Adjustment Details</span>
                    { (adjustmentAmount || employee.adjustmentAmount) && (
                      <span className="font-bold text-blue-700">Pay Amount: ₹{Math.round(Number(adjustmentAmount || employee.adjustmentAmount)).toLocaleString()}</span>
                    )}
                  </div>
                  {(adjustmentReview || employee.adjustmentReview) && (
                    <p className="italic text-blue-600">"{adjustmentReview || employee.adjustmentReview}"</p>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Status Message for current month */}
          {isCurrentMonth && (
            <div className="p-4 bg-amber-50 text-amber-700 rounded-xl border border-amber-100 flex gap-3 text-xs leading-relaxed">
              <AlertCircle size={16} className="shrink-0" />
              <p>Salary will be finalized at the end of the month. Showing estimated deductions based on current attendance.</p>
            </div>
          )}
        </div>

        {/* Action Footer */}
        {!isCurrentMonth && (
          <div className="p-6 border-t border-gray-100 bg-gray-50 flex gap-3">
            {employee.status === 'Processed' || employee.status === 'Pending' ? (
              <>
                <button 
                  onClick={() => handleUpdateStatus('Processed')}
                  disabled={isSubmitting}
                  className="flex-1 py-3 bg-white border border-gray-200 text-gray-700 hover:bg-gray-50 rounded-xl font-bold transition-all shadow-sm disabled:opacity-50"
                >
                  Save Adjustment
                </button>
                <button 
                  onClick={() => handleUpdateStatus('Paid')}
                  disabled={isSubmitting}
                  className="flex-[2] py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold transition-all shadow-md shadow-blue-500/20 active:scale-95 disabled:opacity-50"
                >
                  Confirm Payment
                </button>
              </>
            ) : employee.status === 'Paid' ? (
              <div className="w-full py-3 bg-emerald-100 text-emerald-700 rounded-xl font-bold text-center flex items-center justify-center gap-2">
                <BadgeCheck size={18} /> Payment Completed
              </div>
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
}
