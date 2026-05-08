import { X, AlertCircle, Download, CreditCard } from "lucide-react";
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

  return (
    <div className="fixed inset-0 z-[100] flex items-start justify-center p-4 sm:p-6 pt-24 overflow-y-auto">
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
            <h2 className="text-2xl font-bold text-gray-900">Salary Breakdown</h2>
            <p className="text-sm text-gray-500 mt-1">{employee.employeeName} ({employee.empId})</p>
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

          {/* Top Cards */}
          <div className={cn("grid gap-4", isCurrentMonth ? "grid-cols-1" : "grid-cols-2")}>
            <div className="bg-gray-50/80 rounded-2xl p-4 border border-gray-100">
              <p className="text-xs font-semibold text-gray-500 mb-1">Base Salary</p>
              <h3 className="text-2xl font-bold text-gray-900">₹{Number(employee.baseSalary).toLocaleString('en-IN')}</h3>
            </div>
            {!isCurrentMonth && (
              <div className="bg-blue-50/80 rounded-2xl p-4 border border-blue-100">
                <p className="text-xs font-semibold text-blue-600 mb-1">Net Payable</p>
                <h3 className="text-2xl font-bold text-blue-700">₹{Number(employee.finalSalary).toLocaleString('en-IN')}</h3>
              </div>
            )}
          </div>

          {/* Attendance Breakdown */}
          <div>
            <div className="flex justify-between items-center mb-3">
              <h4 className="text-sm font-bold text-gray-900">Attendance Breakdown</h4>
              <p className="text-[11px] font-bold text-gray-500 bg-gray-100 px-2 py-0.5 rounded-lg">Total Days: {totalDays}</p>
            </div>
            <div className="grid grid-cols-5 gap-3">
              <div className="bg-emerald-50/50 rounded-xl p-3 border border-emerald-100">
                <p className="text-[10px] font-semibold text-emerald-600 mb-1">Paid Days</p>
                <p className="text-lg font-bold text-emerald-700">{employee.totalPresent}</p>
              </div>
              <div className="bg-fuchsia-50/50 rounded-xl p-3 border border-fuchsia-100">
                <p className="text-[10px] font-semibold text-fuchsia-600 mb-1">WFH</p>
                <p className="text-lg font-bold text-fuchsia-700">{employee.totalWfh || 0}</p>
              </div>
              <div className="bg-amber-50/50 rounded-xl p-3 border border-amber-100">
                <p className="text-[10px] font-semibold text-amber-600 mb-1">Late</p>
                <p className="text-lg font-bold text-amber-700">{employee.totalLate || 0}</p>
              </div>
              <div className="bg-teal-50/50 rounded-xl p-3 border border-teal-100">
                <p className="text-[10px] font-semibold text-teal-600 mb-1">Paid Leave</p>
                <p className="text-lg font-bold text-teal-700">{employee.totalLeaves > 0 ? 1 : 0}</p>
              </div>
              <div className="bg-rose-50/50 rounded-xl p-3 border border-rose-100">
                <p className="text-[10px] font-semibold text-rose-600 mb-1">Unpaid L.</p>
                <p className="text-lg font-bold text-rose-700">{employee.totalLeaves > 1 ? employee.totalLeaves - 1 : 0}</p>
              </div>
            </div>
          </div>

          {/* Detailed Breakdown */}
          {(!isCurrentMonth && Number(employee.deductions) > 0) && (
            <div className="border border-gray-200/60 rounded-2xl overflow-hidden shadow-sm">
              <div className="p-4 border-b border-gray-100 flex items-center gap-2 bg-gray-50/50">
                <AlertCircle size={18} className="text-rose-500" />
                <h4 className="font-bold text-gray-900">Salary Deductions Breakdown</h4>
              </div>

              <div className="p-4 space-y-4">
                {employee.totalHalfDays > 0 && (
                  <div className="flex justify-between items-start">
                    <div className="flex gap-2">
                      <div className="mt-1.5 w-1.5 h-1.5 rounded-full bg-rose-500 shrink-0"></div>
                      <div>
                        <p className="text-sm font-bold text-gray-900">Half Day Deductions</p>
                        <p className="text-xs font-medium text-gray-500">{employee.totalHalfDays} days (0.5 pay cut per day)</p>
                      </div>
                    </div>
                    <p className="text-sm font-bold text-rose-600">-₹{(employee.totalHalfDays * (employee.baseSalary / totalDays) * 0.5).toFixed(0)}</p>
                  </div>
                )}

                {employee.totalAbsent > 0 && (
                  <div className="flex justify-between items-start">
                    <div className="flex gap-2">
                      <div className="mt-1.5 w-1.5 h-1.5 rounded-full bg-rose-500 shrink-0"></div>
                      <div>
                        <p className="text-sm font-bold text-gray-900">Absents</p>
                        <p className="text-xs font-medium text-gray-500">{employee.totalAbsent} days full deduction</p>
                      </div>
                    </div>
                    <p className="text-sm font-bold text-rose-600">-₹{(employee.totalAbsent * (employee.baseSalary / totalDays)).toFixed(0)}</p>
                  </div>
                )}

                {employee.totalLeaves > 1 && (
                  <div className="flex justify-between items-start">
                    <div className="flex gap-2">
                      <div className="mt-1.5 w-1.5 h-1.5 rounded-full bg-rose-500 shrink-0"></div>
                      <div>
                        <p className="text-sm font-bold text-gray-900">Unpaid Leaves</p>
                        <p className="text-xs font-medium text-gray-500">{employee.totalLeaves - 1} days (Beyond 1 paid leave)</p>
                      </div>
                    </div>
                    <p className="text-sm font-bold text-rose-600">-₹{((employee.totalLeaves - 1) * (employee.baseSalary / totalDays)).toFixed(0)}</p>
                  </div>
                )}

                <div className="pt-4 border-t border-gray-100 flex justify-between items-center">
                  <p className="text-sm font-bold text-gray-900">Total Deductions</p>
                  <p className="text-sm font-bold text-rose-600">-₹{Number(employee.deductions).toLocaleString('en-IN')}</p>
                </div>
              </div>
            </div>
          )}

          {/* Final Summary */}
          {!isCurrentMonth && (
            <div className="space-y-3 pt-2">
              <div className="flex justify-between items-center">
                <p className="text-sm font-semibold text-gray-500">Base Salary</p>
                <p className="text-sm font-bold text-gray-900">₹{Number(employee.baseSalary).toLocaleString('en-IN')}</p>
              </div>
              <div className="flex justify-between items-center">
                <p className="text-sm font-semibold text-rose-600">Deductions</p>
                <p className="text-sm font-bold text-rose-600">-₹{Number(employee.deductions).toLocaleString('en-IN')}</p>
              </div>
              <div className="pt-3 border-t border-gray-100 flex justify-between items-center">
                <p className="text-base font-bold text-gray-900">Net Payable</p>
                <p className="text-xl font-bold text-blue-600">₹{Number(employee.finalSalary).toLocaleString('en-IN')}</p>
              </div>
            </div>
          )}


        </div>

        {/* Footer */}
        <div className="p-6 border-t border-gray-100/50 bg-white/50 grid grid-cols-2 sm:grid-cols-3 gap-3">
          <button 
            className="px-4 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold shadow-md shadow-blue-500/20 transition-all flex items-center justify-center gap-2"
          >
            <Download size={18} />
            <span className="hidden sm:inline">Download</span> Payslip
          </button>
          
          {!isCurrentMonth && (
            employee.status === 'Paid' ? (
              <div className="px-4 py-3 bg-emerald-50 text-emerald-700 rounded-xl font-bold flex items-center justify-center gap-2 border border-emerald-100">
                <CreditCard size={18} />
                Already Paid
              </div>
            ) : employee.status === 'Processed' ? (
              <button 
                onClick={handleMarkAsPaid}
                className="px-4 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold shadow-md shadow-emerald-500/20 transition-all flex items-center justify-center gap-2"
              >
                <CreditCard size={18} />
                Mark as Paid
              </button>
            ) : (
              <button 
                onClick={() => alert("Please click 'Process Salary' (the green document icon in the table) to calculate the salary before marking it as paid.")}
                className="px-4 py-3 bg-amber-100 text-amber-800 hover:bg-amber-200 rounded-xl font-bold shadow-md shadow-amber-500/20 transition-all flex items-center justify-center gap-2"
              >
                <AlertCircle size={18} />
                Process First
              </button>
            )
          )}

          <button 
            onClick={onClose}
            className="col-span-2 sm:col-span-1 px-6 py-3 border border-gray-200/80 bg-white/80 text-gray-700 rounded-xl font-bold hover:bg-white transition-colors shadow-sm"
          >
            Close
          </button>
        </div>


      </div>
    </div>
  );
}
