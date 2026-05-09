import { useState, useRef, useEffect } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend
} from "recharts";
import { ChevronLeft, ChevronRight, Activity, Zap, Calendar as CalendarIcon, Filter, X } from "lucide-react";
import dayjs from "dayjs";

export default function AttendanceChart({ data = [], isLoading, onRangeChange }) {
  const [currentPage, setCurrentPage] = useState(0);
  const [showPicker, setShowPicker] = useState(false);
  const [localStartDate, setLocalStartDate] = useState(dayjs().subtract(30, 'day').format('YYYY-MM-DD'));
  const [localEndDate, setLocalEndDate] = useState(dayjs().format('YYYY-MM-DD'));
  const pickerRef = useRef(null);
  
  const itemsPerPage = 15; 

  const chartData = data.map(item => ({
    name: dayjs(item.date).format('DD MMM').toUpperCase(),
    present: item.present || 0,
    absent: item.absent || 0,
    onLeave: item.on_leave || 0
  }));

  const totalPages = Math.ceil(chartData.length / itemsPerPage);
  const paginatedData = chartData.slice(
    currentPage * itemsPerPage,
    (currentPage + 1) * itemsPerPage
  );

  const handlePrev = () => setCurrentPage(prev => Math.max(0, prev - 1));
  const handleNext = () => setCurrentPage(prev => Math.min(totalPages - 1, prev + 1));

  const applyFilter = () => {
    if (onRangeChange) {
      onRangeChange(localStartDate, localEndDate);
    }
    setShowPicker(false);
  };

  // Close picker when clicking outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (pickerRef.current && !pickerRef.current.contains(event.target)) {
        setShowPicker(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white/40 backdrop-blur-xl border border-white/40 p-5 rounded-4xl shadow-2xl shadow-indigo-500/10 min-w-[180px] animate-in zoom-in duration-300 relative overflow-hidden group">
          <div className="absolute top-0 left-0 w-1 h-full bg-linear-to-b from-indigo-500 to-fuchsia-500"></div>
          <p className="text-[10px] font-black text-indigo-500 mb-4 uppercase tracking-[0.2em]">{label}</p>
          <div className="space-y-3">
            {payload.reverse().map((entry, index) => (
              <div key={index} className="flex items-center justify-between gap-6">
                <div className="flex items-center gap-2.5">
                  <div className="w-2.5 h-2.5 rounded-full ring-4 ring-white/30" style={{ backgroundColor: entry.name === 'Present' ? '#8b5cf6' : entry.name === 'On Leave' ? '#f59e0b' : '#f43f5e' }} />
                  <span className="text-xs font-bold text-gray-700">{entry.name}</span>
                </div>
                <span className="text-xs font-black text-gray-900 tabular-nums">{entry.value}</span>
              </div>
            ))}
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="glass-panel p-10 rounded-[3rem] h-full flex flex-col bg-white/30 border border-white/60 shadow-[0_20px_50px_rgba(0,0,0,0.05)] relative overflow-hidden group">
      {/* Decorative Gradient Blobs */}
      <div className="absolute -top-20 -left-20 w-80 h-80 bg-indigo-100/40 rounded-full blur-[100px] pointer-events-none group-hover:bg-indigo-200/50 transition-all duration-1000"></div>
      <div className="absolute -bottom-20 -right-20 w-80 h-80 bg-fuchsia-100/40 rounded-full blur-[100px] pointer-events-none group-hover:bg-fuchsia-200/50 transition-all duration-1000"></div>
      
      <div className="mb-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6 z-20">
        <div className="space-y-1">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-indigo-600 rounded-xl shadow-lg shadow-indigo-200">
               <Zap size={18} className="text-white fill-white" />
            </div>
            <h3 className="text-2xl font-black text-gray-900 tracking-tight">Attendance Dynamics</h3>
          </div>
          <p className="text-sm font-semibold text-gray-400 pl-11">Real-time workforce movement visualization</p>
        </div>
        
        <div className="flex items-center gap-4 relative">
          {/* Custom Integrated Calendar Picker */}
          <div className="relative" ref={pickerRef}>
            <button 
              onClick={() => setShowPicker(!showPicker)}
              className="flex items-center gap-3 px-5 py-3 bg-white/80 backdrop-blur-md rounded-2xl border border-white shadow-sm hover:shadow-md transition-all active:scale-95 group/picker"
            >
              <CalendarIcon size={18} className="text-indigo-500 group-hover/picker:rotate-12 transition-transform" />
              <span className="text-[10px] font-black text-gray-600 uppercase tracking-widest hidden sm:block">
                {dayjs(localStartDate).format('MMM DD')} - {dayjs(localEndDate).format('MMM DD')}
              </span>
              <Filter size={14} className="text-gray-400" />
            </button>

            {showPicker && (
              <div className="absolute right-0 mt-4 w-72 bg-white/95 backdrop-blur-2xl border border-white p-6 rounded-[2.5rem] shadow-2xl z-50 animate-in fade-in slide-in-from-top-4 duration-300">
                <div className="flex items-center justify-between mb-6">
                   <h4 className="text-xs font-black text-gray-900 uppercase tracking-widest">Select Range</h4>
                   <button onClick={() => setShowPicker(false)} className="text-gray-300 hover:text-rose-500 transition-colors"><X size={16} /></button>
                </div>
                
                <div className="space-y-5">
                  <div className="space-y-2">
                    <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest ml-1">From Date</p>
                    <input 
                      type="date" 
                      value={localStartDate}
                      onChange={(e) => setLocalStartDate(e.target.value)}
                      className="w-full bg-gray-50 border border-gray-100 p-3 rounded-xl text-sm font-bold text-gray-700 outline-none focus:border-indigo-300 transition-all"
                    />
                  </div>
                  <div className="space-y-2">
                    <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest ml-1">To Date</p>
                    <input 
                      type="date" 
                      value={localEndDate}
                      onChange={(e) => setLocalEndDate(e.target.value)}
                      className="w-full bg-gray-50 border border-gray-100 p-3 rounded-xl text-sm font-bold text-gray-700 outline-none focus:border-indigo-300 transition-all"
                    />
                  </div>
                  <button 
                    onClick={applyFilter}
                    className="w-full py-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-black text-[10px] uppercase tracking-[0.2em] shadow-lg shadow-indigo-200 transition-all active:scale-95 mt-2"
                  >
                    Apply Filter
                  </button>
                </div>
              </div>
            )}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center gap-2 bg-white/60 backdrop-blur-md p-1.5 rounded-2xl border border-white shadow-sm">
              <button 
                onClick={handlePrev}
                disabled={currentPage === 0 || isLoading}
                className="p-2.5 text-gray-500 hover:text-indigo-600 hover:bg-white disabled:opacity-20 disabled:hover:bg-transparent rounded-xl transition-all hover:scale-110 active:scale-95"
              >
                <ChevronLeft size={20} strokeWidth={3} />
              </button>
              <div className="px-4 text-center min-w-[70px]">
                <p className="text-[10px] font-black text-gray-400 uppercase tracking-tighter">View</p>
                <p className="text-xs font-black text-indigo-600 tabular-nums">{currentPage + 1} <span className="text-gray-300 mx-0.5">/</span> {totalPages}</p>
              </div>
              <button 
                onClick={handleNext}
                disabled={currentPage >= totalPages - 1 || isLoading}
                className="p-2.5 text-gray-500 hover:text-indigo-600 hover:bg-white disabled:opacity-20 disabled:hover:bg-transparent rounded-xl transition-all hover:scale-110 active:scale-95"
              >
                <ChevronRight size={20} strokeWidth={3} />
              </button>
            </div>
          )}
        </div>
      </div>
      
      <div className="flex-1 w-full min-h-0 z-10 relative">
        {isLoading ? (
          <div className="w-full h-full flex items-center justify-center">
            <div className="relative">
               <div className="w-16 h-16 border-4 border-indigo-500/10 rounded-full" />
               <div className="absolute top-0 left-0 w-16 h-16 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
            </div>
          </div>
        ) : paginatedData.length === 0 ? (
          <div className="w-full h-full flex items-center justify-center">
            <div className="text-center group/empty">
              <div className="w-20 h-20 bg-indigo-50 rounded-4xl flex items-center justify-center mx-auto mb-6 border border-indigo-100 group-hover/empty:scale-110 group-hover/empty:rotate-12 transition-all duration-500">
                <Activity size={32} className="text-indigo-300" />
              </div>
              <p className="text-lg font-black text-gray-900 tracking-tight">Awaiting Statistics</p>
              <p className="text-sm font-bold text-gray-400 mt-1">Check back once the workforce checks in</p>
            </div>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={paginatedData}
              margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
              barCategoryGap="30%"
            >
              <defs>
                <linearGradient id="colorPresent" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#8b5cf6" stopOpacity={0.9}/>
                  <stop offset="100%" stopColor="#6366f1" stopOpacity={1}/>
                </linearGradient>
                <linearGradient id="colorLeave" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#fbbf24" stopOpacity={0.9}/>
                  <stop offset="100%" stopColor="#f59e0b" stopOpacity={1}/>
                </linearGradient>
                <linearGradient id="colorAbsent" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#f43f5e" stopOpacity={0.9}/>
                  <stop offset="100%" stopColor="#e11d48" stopOpacity={1}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="6 6" vertical={false} stroke="#e2e8f0" strokeOpacity={0.4} />
              <XAxis 
                dataKey="name" 
                axisLine={false} 
                tickLine={false} 
                tick={{ fill: '#64748b', fontSize: 10, fontWeight: 800 }} 
                dy={10}
              />
              <YAxis 
                axisLine={false} 
                tickLine={false} 
                tick={{ fill: '#64748b', fontSize: 10, fontWeight: 800 }}
              />
              <Tooltip 
                content={<CustomTooltip />} 
                cursor={{ fill: 'rgba(99, 102, 241, 0.04)', radius: 20 }} 
              />
              <Legend 
                verticalAlign="top" 
                align="right" 
                iconType="circle"
                iconSize={8}
                wrapperStyle={{ paddingBottom: '40px' }}
                formatter={(value) => (
                  <span className="text-[10px] font-black text-gray-500 uppercase tracking-widest ml-2 hover:text-indigo-600 transition-colors cursor-pointer">
                    {value}
                  </span>
                )}
              />
              <Bar 
                dataKey="present" 
                name="Present" 
                stackId="a"
                fill="url(#colorPresent)" 
                radius={[0, 0, 0, 0]} 
                animationDuration={1200}
                animationEasing="ease-out"
              />
              <Bar 
                dataKey="absent" 
                name="Absent" 
                stackId="a"
                fill="url(#colorAbsent)" 
                radius={[0, 0, 0, 0]} 
                animationDuration={1200}
                animationEasing="ease-out"
              />
               <Bar 
                dataKey="onLeave" 
                name="On Leave" 
                stackId="a"
                fill="url(#colorLeave)" 
                radius={[12, 12, 0, 0]} 
                animationDuration={1200}
                animationEasing="ease-out"
                style={{ filter: 'drop-shadow(0 4px 6px rgba(0,0,0,0.05))' }}
              />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
