import { useState, useEffect, useMemo } from "react";
import {
  TrendingUp,
  Calendar as CalendarIcon,
  AlertCircle,
  Clock,
  Briefcase,
  PieChart as PieIcon,
  ChevronLeft,
  ChevronRight
} from "lucide-react";
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer
} from 'recharts';
import { useDispatch, useSelector } from "react-redux";
import { fetchReportSummary } from "../redux/slices/reportSlice";
import { cn } from "../lib/utils";
import ErrorBanner from "../components/common/ErrorBanner";
import Skeleton, { CardSkeleton } from "../components/common/Skeleton";
import dayjs from "dayjs";

const COLORS = ['#8B5CF6', '#EC4899', '#10B981', '#F59E0B', '#3B82F6', '#EF4444'];

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-white/80 backdrop-blur-md border border-white/50 p-4 rounded-2xl shadow-xl min-w-[150px]">
        <p className="text-[10px] font-black text-gray-400 mb-3 uppercase tracking-widest">{label || 'Value'}</p>
        <div className="space-y-2">
          {payload.map((entry, index) => (
            <div key={index} className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color || entry.fill }} />
                <span className="text-xs font-bold text-gray-600">{entry.name}:</span>
              </div>
              <span className="text-xs font-black text-gray-900">
                {entry.value}
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  }
  return null;
};

export default function Reports() {
  const dispatch = useDispatch();
  const { summary, loading, error } = useSelector((state) => state.reports);
  const [currentDate, setCurrentDate] = useState(dayjs());

  useEffect(() => {
    const startDate = currentDate.startOf('month').format('YYYY-MM-DD');
    const endDate = currentDate.endOf('month').format('YYYY-MM-DD');
    dispatch(fetchReportSummary({ startDate, endDate }));
  }, [dispatch, currentDate]);

  const avgAttendance = useMemo(() => {
    if (!summary.attendanceTrends || summary.attendanceTrends.length === 0) return "0%";
    const totals = summary.attendanceTrends.reduce((acc, curr) => {
      acc.present += Number(curr.present || 0);
      acc.absent += Number(curr.absent || 0);
      return acc;
    }, { present: 0, absent: 0 });
    
    const totalCount = totals.present + totals.absent;
    if (totalCount === 0) return "0%";
    return `${Math.round((totals.present / totalCount) * 100)}%`;
  }, [summary.attendanceTrends]);

  const leavePieData = summary.leaveDistribution?.map(item => ({
    name: item.type,
    value: item.count
  })) || [];

  return (
    <div className="pb-12 space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h2 className="text-3xl font-black text-gray-900 tracking-tight">Advanced Analytics</h2>
          <p className="text-gray-500 mt-1 text-lg font-medium">Data-driven insights for your workforce</p>
        </div>
        <div className="flex items-center gap-2 bg-white border border-gray-100 p-2 rounded-xl shadow-sm">
          <button
            onClick={() => setCurrentDate(currentDate.subtract(1, 'month'))}
            className="p-1.5 text-gray-400 hover:text-gray-900 hover:bg-gray-50 rounded-lg transition-colors cursor-pointer"
          >
            <ChevronLeft size={20} />
          </button>
          <div className="flex items-center gap-2 text-gray-700 font-bold text-sm px-2 select-none">
            <CalendarIcon size={16} className="text-violet-500" />
            {currentDate.format('MMMM YYYY')}
          </div>
          <button
            onClick={() => setCurrentDate(currentDate.add(1, 'month'))}
            className="p-1.5 text-gray-400 hover:text-gray-900 hover:bg-gray-50 rounded-lg transition-colors cursor-pointer"
          >
            <ChevronRight size={20} />
          </button>
        </div>
      </div>

      <ErrorBanner
        title="Failed to load reports"
        message={error}
        onRetry={() => {
          const startDate = currentDate.startOf('month').format('YYYY-MM-DD');
          const endDate = currentDate.endOf('month').format('YYYY-MM-DD');
          dispatch(fetchReportSummary({ startDate, endDate }));
        }}
      />

      {loading && !summary.attendanceTrends && (
        <div className="space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <CardSkeleton /><CardSkeleton /><CardSkeleton /><CardSkeleton />
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="glass-panel rounded-[2.5rem] p-8 h-[400px]">
              <Skeleton width="100%" height="100%" borderRadius="2rem" />
            </div>
            <div className="glass-panel rounded-[2.5rem] p-8 h-[400px]">
              <Skeleton width="100%" height="100%" borderRadius="2rem" />
            </div>
          </div>
        </div>
      )}

      {!loading && summary.attendanceTrends && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <StatCard title="Avg. Attendance" value={avgAttendance} subValue={`Workforce stability`} icon={TrendingUp} color="violet" />
            <StatCard title="Pending Leaves" value={summary.pendingLeaves || 0} subValue="Requires attention" icon={AlertCircle} color="amber" />
            <StatCard title="Late Rate" value={summary.topLate?.length > 0 ? "High" : "Low"} subValue="Frequent late comers" icon={Clock} color="fuchsia" />
            <StatCard title="Active Employees" value={summary.activeEmployees || 0} subValue="Total workforce" icon={Briefcase} color="emerald" />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Leave Types Section */}
            <div className="glass-panel rounded-[2.5rem] p-8 shadow-xl shadow-fuchsia-900/5 relative overflow-hidden flex flex-col min-h-[450px]">
               <div className="flex items-center gap-3 mb-8">
                <PieIcon className="text-fuchsia-500" size={24} />
                <h3 className="text-xl font-black text-gray-900 tracking-tight">Leave Distribution</h3>
              </div>
              <div className="flex-1 h-[250px]">
                {leavePieData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie 
                        data={leavePieData} 
                        innerRadius={80} 
                        outerRadius={110} 
                        paddingAngle={8} 
                        dataKey="value" 
                        animationBegin={0} 
                        animationDuration={1500}
                      >
                        {leavePieData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip content={<CustomTooltip />} />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="py-20 text-center flex-1 flex flex-col items-center justify-center">
                    <div className="w-24 h-24 bg-fuchsia-50/50 rounded-full flex items-center justify-center mb-6 border border-fuchsia-100/50 shadow-inner">
                      <PieIcon size={40} className="text-fuchsia-200" />
                    </div>
                    <p className="text-xl font-black text-gray-900 tracking-tight">No Leave Data</p>
                    <p className="text-sm font-bold text-gray-400 mt-2 max-w-[200px] mx-auto">No approved leave records found in this period.</p>
                  </div>
                )}
              </div>
              {leavePieData.length > 0 && (
                <div className="mt-8 grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {leavePieData.map((item, i) => (
                    <div key={i} className="flex items-center gap-2 bg-gray-50/50 p-3 rounded-2xl border border-gray-100 hover:bg-white hover:shadow-md transition-all group">
                      <div className="w-2.5 h-2.5 rounded-full ring-4 ring-white shadow-sm" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                      <div className="min-w-0">
                        <p className="text-[10px] font-black text-gray-400 uppercase tracking-tighter truncate">{item.name}</p>
                        <p className="text-sm font-black text-gray-900">{item.value}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Late Comers Section */}
            <div className="glass-panel rounded-[2.5rem] p-8 shadow-xl shadow-rose-900/5 relative overflow-hidden flex flex-col min-h-[450px]">
              <div className="flex items-center gap-3 mb-8">
                <Clock className="text-rose-500" size={24} />
                <h3 className="text-xl font-black text-gray-900 tracking-tight">Top Late Comers</h3>
              </div>
              <div className="space-y-4 flex-1 overflow-y-auto pr-2 custom-scrollbar">
                {summary.topLate?.slice(0, 10).map((item, i) => (
                  <div key={i} className="flex items-center justify-between p-4 bg-gray-50/50 rounded-2xl border border-gray-100 group hover:bg-white hover:shadow-xl transition-all duration-300">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center font-black text-sm shadow-sm group-hover:scale-110 transition-transform">
                        {item.name[0]}
                      </div>
                      <div>
                        <p className="text-base font-black text-gray-900">{item.name}</p>
                        <p className="text-[10px] font-bold text-gray-400 tracking-widest uppercase">ID: {item.empId}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-2xl font-black text-rose-600 leading-none">{item.count}</p>
                      <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest mt-1">Late Days</p>
                    </div>
                  </div>
                ))}
                {(!summary.topLate || summary.topLate.length === 0) && (
                  <div className="py-20 text-center flex-1 flex flex-col items-center justify-center">
                    <div className="w-24 h-24 bg-rose-50 rounded-full flex items-center justify-center mb-6 border border-rose-100 shadow-inner">
                      <Clock size={40} className="text-rose-200" />
                    </div>
                    <p className="text-xl font-black text-gray-900 tracking-tight">Zero Late Arrivals</p>
                    <p className="text-sm font-bold text-gray-400 mt-2 max-w-[200px] mx-auto">Everyone is showing up on time. Incredible!</p>
                  </div>
                )}
              </div>
            </div>

            {/* Pending Work Section */}
            <div className="glass-panel rounded-[2.5rem] p-8 shadow-xl shadow-amber-900/5 relative overflow-hidden flex flex-col min-h-[450px]">
              <div className="flex items-center gap-3 mb-8">
                <AlertCircle className="text-amber-500" size={24} />
                <h3 className="text-xl font-black text-gray-900 tracking-tight">Pending Work</h3>
              </div>
              <div className="space-y-4 flex-1 overflow-y-auto pr-2 custom-scrollbar">
                {summary.pendingWorkStats?.slice(0, 10).map((item, i) => (
                  <div key={i} className="flex items-center justify-between p-4 bg-gray-50/50 rounded-2xl border border-gray-100 group hover:bg-white hover:shadow-xl transition-all duration-300">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center font-black text-sm shadow-sm group-hover:scale-110 transition-transform">
                        {item.name[0]}
                      </div>
                      <div>
                        <p className="text-base font-black text-gray-900">{item.name}</p>
                        <p className="text-[10px] font-bold text-gray-400 tracking-widest uppercase">ID: {item.empId}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-2xl font-black text-amber-600 leading-none">{item.count}</p>
                      <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest mt-1">Pending Days</p>
                    </div>
                  </div>
                ))}
                {(!summary.pendingWorkStats || summary.pendingWorkStats.length === 0) && (
                  <div className="py-20 text-center flex-1 flex flex-col items-center justify-center">
                    <div className="w-24 h-24 bg-amber-50 rounded-full flex items-center justify-center mb-6 border border-amber-100 shadow-inner">
                      <AlertCircle size={40} className="text-amber-200" />
                    </div>
                    <p className="text-xl font-black text-gray-900 tracking-tight">No Pending Work</p>
                    <p className="text-sm font-bold text-gray-400 mt-2 max-w-[200px] mx-auto">Everyone has completed their tasks. Great job!</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function StatCard({ title, value, subValue, icon: Icon, color }) {
  const colorMap = {
    violet: "bg-violet-50 text-violet-600 border-violet-100",
    amber: "bg-amber-50 text-amber-600 border-amber-100",
    emerald: "bg-emerald-50 text-emerald-600 border-emerald-100",
    fuchsia: "bg-fuchsia-50 text-fuchsia-600 border-fuchsia-100",
  };

  return (
    <div className="glass-panel rounded-4xl p-7 hover:shadow-2xl hover:translate-y-[-6px] transition-all duration-500 border border-white/50 relative overflow-hidden group">
      <div className={cn("h-14 w-14 rounded-2xl flex items-center justify-center shrink-0 border mb-5 transition-all group-hover:scale-110 duration-500", colorMap[color])}>
        <Icon size={28} />
      </div>
      <div>
        <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-2">{title}</h4>
        <h3 className="text-3xl font-black text-gray-900 tracking-tight">{value}</h3>
        <p className="text-[11px] font-bold text-gray-500 mt-1">{subValue}</p>
      </div>
      <div className="absolute -bottom-6 -right-6 w-20 h-20 bg-gray-50 rounded-full blur-2xl opacity-0 group-hover:opacity-100 transition-opacity"></div>
    </div>
  );
}
