import { X, AlertCircle, CreditCard, Banknote, Calendar, Clock, Home, UserCheck, UserX } from "lucide-react";
import { cn } from "../../lib/utils";
import { useDispatch } from "react-redux";
import { updateSalaryStatus } from "../../redux/slices/salarySlice";
import dayjs from "dayjs";


export default function SalaryBreakdownModal({ employee, onClose }) {
  const dispatch = useDispatch();
  if (!employee) return null;

  const currentMonthStr = dayjs().format('MM-YYYY');
  const modalMonthStr = dayjs(`${employee.year}-${employee.month}-01`).format('MM-YYYY');
  const isCurrentMonth = currentMonthStr === modalMonthStr;

  const handleMarkAsPaid = async () => {
    if (window.confirm(`Are you sure you want to mark salary for ${employee.employeeName} as PAID?`)) {
      await dispatch(updateSalaryStatus({ salaryId: employee.id, status: 'Paid' }));
      onClose();
    }
  };


  const start = dayjs(`${employee.year}-${employee.month}-01`);
  const totalDays = start.daysInMonth();

  const insightCards = [
    { label: 'Paid Days', value: employee.totalPresent, icon: UserCheck, color: 'emerald', bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-100' },
    { label: 'WFH', value: employee.totalWfh || 0, icon: Home, color: 'fuchsia', bg: 'bg-fuchsia-50', text: 'text-fuchsia-700', border: 'border-fuchsia-100' },
    { label: 'Late', value: employee.totalLate || 0, icon: Clock, color: 'amber', bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-100' },
    { label: 'Paid Leave', value: employee.totalLeaves > 0 ? 1 : 0, icon: Calendar, color: 'indigo', bg: 'bg-indigo-50', text: 'text-indigo-700', border: 'border-indigo-100' },
    { label: 'Unpaid L.', value: employee.totalLeaves > 1 ? employee.totalLeaves - 1 : 0, icon: UserX, color: 'rose', bg: 'bg-rose-50', text: 'text-rose-700', border: 'border-rose-100' }
  ];

  return (
    <div className="fixed inset-0 z-100 flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
      <div className="absolute inset-0 bg-gray-900/70 backdrop-blur-md transition-opacity" onClick={onClose}></div>

      <div className="bg-white rounded-[3rem] w-full max-w-2xl relative z-10 shadow-[0_32px_64px_-12px_rgba(0,0,0,0.14)] overflow-hidden flex flex-col max-h-[90vh] transform transition-all animate-in fade-in zoom-in duration-500">
        
        {/* Header */}
        <div className="p-10 pb-6 flex items-start justify-between">
          <div className="space-y-1">
            <h2 className="text-3xl font-black text-gray-900 tracking-tight">Salary Breakdown</h2>
            <div className="flex items-center gap-3">
               <span className="px-3 py-1 bg-indigo-50 text-indigo-600 rounded-lg text-xs font-black uppercase tracking-widest">{employee.empId}</span>
               <span className="text-lg font-bold text-gray-400">{employee.employeeName}</span>
            </div>
          </div>
          <button onClick={onClose} className="text-gray-300 hover:text-rose-500 p-2 hover:bg-rose-50 rounded-2xl transition-all duration-300">
            <X size={28} strokeWidth={3} />
          </button>
        </div>

        {/* Body */}
        <div className="p-10 pt-4 overflow-y-auto space-y-10 custom-scrollbar">

          {/* Salary Highlights */}
          <div className={cn("grid gap-6", isCurrentMonth ? "grid-cols-1" : "grid-cols-2")}>
            <div className="relative group overflow-hidden bg-gray-50 rounded-[2.5rem] p-8 border border-gray-100 transition-all hover:bg-white hover:shadow-xl hover:shadow-gray-100 duration-500">
              <Banknote className="absolute -right-4 -bottom-4 w-32 h-32 text-gray-200/50 -rotate-12 group-hover:rotate-0 transition-transform duration-700" />
              <p className="text-xs font-black text-gray-400 uppercase tracking-[0.2em] mb-3">Base Salary</p>
              <h3 className="text-4xl font-black text-gray-900 tracking-tighter">₹{Number(employee.baseSalary).toLocaleString('en-IN')}</h3>
            </div>
            
            {!isCurrentMonth && (
              <div className="relative group overflow-hidden bg-indigo-600 rounded-[2.5rem] p-8 transition-all hover:shadow-2xl hover:shadow-indigo-200 duration-500">
                <CreditCard className="absolute -right-4 -bottom-4 w-32 h-32 text-white/10 -rotate-12 group-hover:rotate-0 transition-transform duration-700" />
                <p className="text-xs font-black text-white/60 uppercase tracking-[0.2em] mb-3">Net Payable</p>
                <h3 className="text-4xl font-black text-white tracking-tighter">₹{Number(employee.finalSalary).toLocaleString('en-IN')}</h3>
              </div>
            )}
          </div>

          {/* Attendance Insights */}
          <div className="space-y-6">
            <div className="flex items-center justify-between border-b border-gray-100 pb-4">
              <h4 className="text-sm font-black text-gray-900 uppercase tracking-[0.15em] flex items-center gap-2">
                <Calendar size={18} className="text-indigo-500" />
                Attendance Insights
              </h4>
              <span className="text-[10px] font-black text-gray-400 bg-gray-50 px-3 py-1.5 rounded-full uppercase border border-gray-100">
                Cycle: {totalDays} Days
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
              {insightCards.map((card, i) => (
                <div key={i} className={cn("group flex flex-col items-center text-center p-5 rounded-4xl border transition-all hover:translate-y-[-4px] duration-300", card.bg, card.border)}>
                  <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center mb-4 shadow-sm group-hover:scale-110 transition-transform bg-white", card.text)}>
                     <card.icon size={20} strokeWidth={2.5} />
                  </div>
                  <p className="text-[9px] font-black uppercase tracking-tighter text-gray-500 mb-1">{card.label}</p>
                  <p className={cn("text-2xl font-black tracking-tight", card.text)}>{card.value}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Detailed Deductions */}
          {(!isCurrentMonth && Number(employee.deductions) > 0) && (
            <div className="bg-rose-50/30 rounded-[2.5rem] border border-rose-100/50 p-8 space-y-6">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-rose-50 rounded-xl">
                  <AlertCircle size={20} className="text-rose-500" />
                </div>
                <h4 className="text-sm font-black text-gray-900 uppercase tracking-widest">Deductions Breakdown</h4>
              </div>

              <div className="space-y-4">
                {[
                  { condition: employee.totalHalfDays > 0, label: 'Half Day Cut', count: employee.totalHalfDays, val: (employee.totalHalfDays * (employee.baseSalary / totalDays) * 0.5) },
                  { condition: employee.totalAbsent > 0, label: 'Absent Deductions', count: employee.totalAbsent, val: (employee.totalAbsent * (employee.baseSalary / totalDays)) },
                  { condition: employee.totalLeaves > 1, label: 'Unpaid Leave Cut', count: employee.totalLeaves - 1, val: ((employee.totalLeaves - 1) * (employee.baseSalary / totalDays)) }
                ].filter(d => d.condition).map((d, i) => (
                  <div key={i} className="flex justify-between items-center bg-white/50 p-4 rounded-2xl border border-white">
                    <div>
                      <p className="text-sm font-bold text-gray-700">{d.label}</p>
                      <p className="text-[10px] font-black text-gray-400 uppercase tracking-tighter">{d.count} Days Impacted</p>
                    </div>
                    <p className="text-base font-black text-rose-600">-₹{d.val.toFixed(0).toLocaleString('en-IN')}</p>
                  </div>
                ))}
                
                <div className="pt-6 border-t border-rose-100 flex justify-between items-center">
                  <p className="text-sm font-black text-gray-900 uppercase tracking-widest">Total Loss</p>
                  <p className="text-2xl font-black text-rose-600 tracking-tighter">₹{Number(employee.deductions).toLocaleString('en-IN')}</p>
                </div>
              </div>
            </div>
          )}

          {/* Action Button */}
          {!isCurrentMonth && employee.status === 'Processed' && (
            <div className="pt-2">
              <button 
                onClick={handleMarkAsPaid}
                className="w-full py-6 bg-emerald-600 hover:bg-emerald-700 text-white rounded-4xl font-black text-sm uppercase tracking-[0.25em] shadow-2xl shadow-emerald-200 transition-all active:scale-[0.98] flex items-center justify-center gap-4 group"
              >
                <CreditCard size={22} className="group-hover:rotate-12 transition-transform" />
                Verify & Mark as Paid
              </button>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
