import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import dayjs from "dayjs";

export default function AttendanceChart({ data = [], isLoading }) {
  const chartData = data.map(item => ({
    name: dayjs(item.date).format('MMM DD'),
    present: item.present || 0,
    absent: item.absent || 0,
    onLeave: item.on_leave || 0
  }));

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white border border-gray-100 p-3 rounded-xl shadow-lg min-w-[140px]">
          <p className="text-xs font-bold text-gray-400 mb-2">{label}</p>
          <div className="space-y-1">
            {payload.map((entry, index) => (
              <div key={index} className="flex items-center justify-between gap-3">
                <span className="text-xs font-medium text-gray-600">{entry.name}</span>
                <span className="text-xs font-bold text-gray-900">{entry.value}</span>
              </div>
            ))}
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="glass-panel p-6 rounded-3xl h-full flex flex-col bg-white border border-gray-100 shadow-sm">
      <div className="mb-6">
        <h3 className="text-lg font-bold text-gray-900">Attendance Trends</h3>
        <p className="text-sm text-gray-500">Current month's attendance overview</p>
      </div>
      
      <div className="flex-1 w-full min-h-0">
        {isLoading ? (
          <div className="w-full h-full flex items-center justify-center">
            <div className="w-6 h-6 border-2 border-violet-500/20 border-t-violet-500 rounded-full animate-spin"></div>
          </div>
        ) : chartData.length === 0 ? (
          <div className="w-full h-full flex items-center justify-center">
            <p className="text-sm text-gray-400">No data found</p>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartData}
              margin={{ top: 10, right: 10, left: -25, bottom: 0 }}
              barGap={8}
            >
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis 
                dataKey="name" 
                axisLine={false} 
                tickLine={false} 
                tick={{ fill: '#94a3b8', fontSize: 11 }} 
                dy={10}
              />
              <YAxis 
                axisLine={false} 
                tickLine={false} 
                tick={{ fill: '#94a3b8', fontSize: 11 }}
              />
              <Tooltip content={<CustomTooltip />} cursor={{ fill: '#f8fafc' }} />
              <Legend 
                verticalAlign="top" 
                align="right" 
                iconType="circle"
                wrapperStyle={{ paddingBottom: '20px' }}
                formatter={(value) => <span className="text-xs font-bold text-gray-500 uppercase">{value}</span>}
              />
              <Bar 
                dataKey="present" 
                name="Present" 
                fill="#8b5cf6" 
                radius={[4, 4, 0, 0]} 
                barSize={24}
              />
              <Bar 
                dataKey="onLeave" 
                name="On Leave" 
                fill="#f97316" 
                radius={[4, 4, 0, 0]} 
                barSize={24}
              />
              <Bar 
                dataKey="absent" 
                name="Absent" 
                fill="#f43f5e" 
                radius={[4, 4, 0, 0]} 
                barSize={24}
              />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
