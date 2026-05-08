import { useState, useEffect } from "react";
import {
  Download,
  TrendingUp,
  Calendar as CalendarIcon,
  BarChart2,
  FileSpreadsheet,
  Loader2,
  AlertCircle,
  Clock,
  UserMinus,
  Briefcase,
  Wallet
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line
} from 'recharts';
import { useDispatch, useSelector } from "react-redux";
import { fetchReportSummary } from "../redux/slices/reportSlice";
import { cn } from "../lib/utils";
import ErrorBanner from "../components/common/ErrorBanner";

const COLORS = ['#8B5CF6', '#EC4899', '#10B981', '#F59E0B', '#3B82F6', '#EF4444'];

export default function Reports() {
  const dispatch = useDispatch();
  const { summary, loading, error } = useSelector((state) => state.reports);

  const [dateRange, setDateRange] = useState("30");

  useEffect(() => {
    dispatch(fetchReportSummary({ days: dateRange }));
  }, [dispatch, dateRange]);

  // Transform data for charts
  const attendanceTrendsData = summary.attendanceTrends?.map(item => ({
    name: new Date(item.date).toLocaleDateString('en-US', { day: 'numeric', month: 'short' }),
    Present: item.present,
    Absent: item.absent,
    Leave: item.on_leave
  })) || [];

  const deptAttendanceData = summary.deptAttendance?.map(item => ({
    name: item.department,
    Present: item.present,
    Absent: item.absent
  })) || [];

  const leavePieData = summary.leaveDistribution?.map(item => ({
    name: item.type,
    value: item.count
  })) || [];

  const salaryTrendData = summary.salaryHistory?.slice().reverse().map(item => ({
    name: new Date(item.year, item.month - 1).toLocaleString('default', { month: 'short' }),
    Payout: parseFloat(item.total_payout)
  })) || [];

  const totalPresent = summary.attendanceTrends?.reduce((acc, curr) => acc + curr.present, 0) || 0;
  const totalAbsent = summary.attendanceTrends?.reduce((acc, curr) => acc + curr.absent, 0) || 0;
  const avgAttendance = (totalPresent + totalAbsent) > 0
    ? Math.round((totalPresent / (totalPresent + totalAbsent)) * 100)
    : 0;

  return (
    <div className="pb-12 space-y-8">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h2 className="text-3xl font-extrabold text-gray-900 tracking-tight">Advanced Analytics</h2>
          <p className="text-gray-500 mt-1 text-lg">In-depth insights into your workforce performance</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <select
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value)}
            className="bg-white border border-gray-200 text-gray-700 px-4 py-2.5 rounded-xl text-sm font-semibold shadow-sm focus:ring-2 focus:ring-violet-500 outline-none transition-all"
          >
            <option value="7">Last 7 Days</option>
            <option value="15">Last 15 Days</option>
            <option value="30">Last 30 Days</option>
            <option value="90">Last 90 Days</option>
          </select>
          <button className="bg-white border border-gray-200 text-gray-700 px-4 py-2.5 rounded-xl text-sm font-semibold shadow-sm hover:bg-gray-50 transition-all flex items-center gap-2">
            <Download size={18} className="text-violet-500" />
            PDF Report
          </button>
          <button className="bg-violet-600 hover:bg-violet-700 text-white px-5 py-2.5 rounded-xl text-sm font-bold shadow-lg shadow-violet-200 transition-all flex items-center gap-2">
            <FileSpreadsheet size={18} />
            Export Excel
          </button>
        </div>
      </div>

      <ErrorBanner
        title="Failed to load reports"
        message={error}
        onRetry={() => dispatch(fetchReportSummary({ days: dateRange }))}
      />

      {loading && (
        <div className="glass-panel rounded-2xl p-5 flex items-center gap-3">
          <Loader2 className="animate-spin text-violet-600" size={18} />
          <span className="text-sm font-semibold text-gray-600">Loading analytics…</span>
        </div>
      )}

      {/* Primary Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Avg. Attendance"
          value={`${avgAttendance}%`}
          subValue={`${totalPresent} total present`}
          icon={TrendingUp}
          color="violet"
        />
        <StatCard
          title="Pending Leaves"
          value={summary.pendingLeaves || 0}
          subValue="Requires your attention"
          icon={AlertCircle}
          color="amber"
        />
        <StatCard
          title="Avg. Late Rate"
          value={summary.topLate?.length > 0 ? "High" : "Low"}
          subValue={`${summary.topLate?.length || 0} frequent late comers`}
          icon={Clock}
          color="fuchsia"
        />
        <StatCard
          title="Total Payout (Monthly)"
          value={`₹${summary.salaryHistory?.length > 0 ? parseFloat(summary.salaryHistory[0].total_payout).toLocaleString() : '0'}`}
          subValue="Last processed month"
          icon={Wallet}
          color="emerald"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Attendance Chart */}
        <div className="lg:col-span-2 glass-panel rounded-[2.5rem] p-8 shadow-sm">
          <div className="flex items-center justify-between mb-8">
            <h3 className="text-xl font-bold text-gray-900">Attendance Trends</h3>
            <div className="flex gap-2">
              <span className="flex items-center gap-1.5 text-xs font-bold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full">
                <div className="w-2 h-2 rounded-full bg-emerald-500" /> Present
              </span>
              <span className="flex items-center gap-1.5 text-xs font-bold text-red-600 bg-red-50 px-2.5 py-1 rounded-full">
                <div className="w-2 h-2 rounded-full bg-red-500" /> Absent
              </span>
            </div>
          </div>
          <div className="h-[350px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={attendanceTrendsData} barGap={0} barCategoryGap="10%">
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F3F4F6" />
                <XAxis
                  dataKey="name"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#94A3B8', fontSize: 11 }}
                  dy={10}
                  interval={Math.floor(attendanceTrendsData.length / 10)}
                />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#94A3B8', fontSize: 12 }} />
                <Tooltip 
                  cursor={{ fill: '#F8FAFC', opacity: 0.5 }}
                  content={({ active, payload, label }) => {
                    if (active && payload && payload.length) {
                      return (
                        <div className="bg-white/90 backdrop-blur-md border border-white/50 p-3 rounded-2xl shadow-xl shadow-gray-200/50 min-w-[120px]">
                          <p className="text-[11px] font-bold text-gray-400 mb-2 uppercase tracking-wider">{label}</p>
                          <div className="space-y-1.5">
                            {payload.map((entry, index) => (
                              <div key={index} className="flex items-center justify-between gap-4">
                                <div className="flex items-center gap-1.5">
                                  <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: entry.color }} />
                                  <span className="text-[10px] font-bold text-gray-600">{entry.name}:</span>
                                </div>
                                <span className="text-[10px] font-extrabold" style={{ color: entry.color }}>{entry.value}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Bar
                  dataKey="Present"
                  stackId="a"
                  fill="#10B981"
                  radius={[0, 0, 0, 0]}
                />
                <Bar
                  dataKey="Absent"
                  stackId="a"
                  fill="#EF4444"
                  radius={[0, 0, 0, 0]}
                />
                <Bar
                  dataKey="Leave"
                  stackId="a"
                  fill="#8B5CF6"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Top Late Comers */}
        <div className="glass-panel rounded-[2.5rem] p-8">
          <div className="flex items-center gap-3 mb-6">
            <Clock className="text-fuchsia-500" size={24} />
            <h3 className="text-xl font-bold text-gray-900">Top Late Comers</h3>
          </div>
          <div className="space-y-6">
            {summary.topLate?.map((item, i) => (
              <div key={i} className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-bold text-gray-900">{item.name}</p>
                  <p className="text-xs text-gray-500">ID: {item.empId}</p>
                </div>
                <div className="text-right">
                  <span className="text-sm font-extrabold text-fuchsia-600 bg-fuchsia-50 px-3 py-1 rounded-lg">
                    {item.count} Days
                  </span>
                </div>
              </div>
            ))}
            {(!summary.topLate || summary.topLate.length === 0) && (
              <div className="py-12 text-center">
                <div className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-gray-50 mb-3">
                  <Clock size={32} className="text-gray-300" />
                </div>
                <p className="text-sm text-gray-400">Everyone's on time!</p>
              </div>
            )}
          </div>
        </div>
      </div>

     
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
    <div className="glass-panel rounded-[2rem] p-7 hover:shadow-xl hover:translate-y-[-4px] transition-all duration-300">
      <div className={cn("h-14 w-14 rounded-2xl flex items-center justify-center shrink-0 border mb-5", colorMap[color])}>
        <Icon size={28} />
      </div>
      <div>
        <h4 className="text-sm font-bold text-gray-400 uppercase tracking-widest mb-1">{title}</h4>
        <h3 className="text-3xl font-extrabold text-gray-900 tracking-tight">{value}</h3>
       
      </div>
    </div>
  );
}
