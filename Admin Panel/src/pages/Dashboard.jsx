import { useEffect, useState, useMemo, useCallback } from "react";
import { Users, UserCheck, UserX, Home, Gift, X } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { fetchAttendance } from "../redux/slices/attendanceSlice";
import { fetchEmployees } from "../redux/slices/employeeSlice";
import StatCard from "../components/dashboard/StatCard";
import AttendanceChart from "../components/dashboard/AttendanceChart";
import { fetchReportSummary } from "../redux/slices/reportSlice";
import QuickActions from "../components/dashboard/QuickActions";
import ErrorBanner from "../components/common/ErrorBanner";
import Skeleton, { CardSkeleton } from "../components/common/Skeleton";

import { socketService } from "../lib/socket";

export default function Dashboard() {
  const dispatch = useDispatch();

  const {
    stats: attendanceStats,
    loading: attendanceLoading,
    error: attendanceError,
  } = useSelector((state) => state.attendance);
  const {
    list: employees,
    loading: employeesLoading,
    error: employeesError,
  } = useSelector((state) => state.employees);
  const {
    summary: reportSummary,
    loading: reportLoading
  } = useSelector((state) => state.reports);

  // Track if celebrations toast has been dismissed (resets on page reload/login)
  const [isDismissed, setIsDismissed] = useState(false);

  const handleDismiss = () => {
    setIsDismissed(true);
  };

  const getOrdinalSuffix = (num) => {
    const j = num % 10, k = num % 100;
    if (j === 1 && k !== 11) return 'st';
    if (j === 2 && k !== 12) return 'nd';
    if (j === 3 && k !== 13) return 'rd';
    return 'th';
  };

  // Calculate active employees with birthdays or work anniversaries today
  const celebrations = useMemo(() => {
    if (!employees || employees.length === 0) return [];

    const today = new Date();
    const todayMonth = today.getMonth() + 1;
    const todayDay = today.getDate();
    const todayYear = today.getFullYear();
    const list = [];

    const parseDateString = (dateVal) => {
      if (!dateVal) return null;
      
      // If it's already a Date object, use its local components
      if (dateVal instanceof Date) {
        return {
          year: dateVal.getFullYear(),
          month: dateVal.getMonth() + 1,
          day: dateVal.getDate()
        };
      }

      // Convert to string and clean it up
      const dateStr = String(dateVal);
      const cleanStr = dateStr.split('T')[0]; // Handles ISO formats
      
      // Parse YYYY-MM-DD
      if (cleanStr.includes('-')) {
        const parts = cleanStr.split('-');
        if (parts.length === 3) {
          return {
            year: Number(parts[0]),
            month: Number(parts[1]),
            day: Number(parts[2])
          };
        }
      }
      
      // Parse DD-MM-YYYY
      if (cleanStr.includes('/')) {
        const parts = cleanStr.split('/');
        if (parts.length === 3) {
          // If first part is day or year
          if (parts[2].length === 4) {
            return {
              year: Number(parts[2]),
              month: Number(parts[1]),
              day: Number(parts[0])
            };
          }
        }
      }

      // Fallback
      try {
        const d = new Date(dateVal);
        if (!isNaN(d.getTime())) {
          return {
            year: d.getFullYear(),
            month: d.getMonth() + 1,
            day: d.getDate()
          };
        }
      } catch {
        // ignore invalid date strings
      }
      
      return null;
    };

    console.log('[Celebrations Debug] Today:', { todayYear, todayMonth, todayDay });

    employees.forEach((emp) => {
      if (emp.status !== 'Active') return;

      // 1. Birthday Check
      const dobParsed = parseDateString(emp.dob);
      if (dobParsed) {
        console.log(`[Celebrations Debug] Employee: ${emp.name}, DOB Parsed:`, dobParsed);
        if (dobParsed.month === todayMonth && dobParsed.day === todayDay) {
          list.push({
            id: `${emp.id}-dob`,
            employeeId: emp.id,
            name: emp.name,
            role: emp.role,
            department: emp.department,
            type: 'birthday',
            years: todayYear - dobParsed.year
          });
        }
      }

      // 2. Anniversary Check
      const joinParsed = parseDateString(emp.joiningDate || emp.joining_date);
      if (joinParsed) {
        console.log(`[Celebrations Debug] Employee: ${emp.name}, Joining Date Parsed:`, joinParsed);
        if (joinParsed.month === todayMonth && joinParsed.day === todayDay) {
          const years = todayYear - joinParsed.year;
          if (years > 0) {
            list.push({
              id: `${emp.id}-anniversary`,
              employeeId: emp.id,
              name: emp.name,
              role: emp.role,
              department: emp.department,
              type: 'anniversary',
              years: years
            });
          }
        }
      }
    });

    console.log('[Celebrations Debug] Computed list today:', list);
    return list;
  }, [employees]);

  const refreshData = useCallback((params = {}) => {
    const today = new Date().toISOString().split('T')[0];
    dispatch(fetchAttendance({ date: today }));
    dispatch(fetchEmployees({ limit: 1000 }));
    // By default, fetch summary with default params (30 days)
    dispatch(fetchReportSummary(params));
  }, [dispatch]);

  useEffect(() => {
    refreshData();

    // Listen for real-time updates
    socketService.onDataRefresh(() => {
      console.log('[Socket] Refreshing dashboard data...');
      refreshData();
    });

    return () => {
      socketService.offDataRefresh();
    };
  }, [refreshData]);

  const handleRetry = () => {
    refreshData();
  };

  const handleRangeChange = (startDate, endDate) => {
    refreshData({ startDate, endDate });
  };

  if ((attendanceLoading || employeesLoading) && employees.length === 0) {
    return (
      <div className="pb-8">
        <div className="mb-8 space-y-2">
          <Skeleton width="200px" height="2rem" borderRadius="0.5rem" />
          <Skeleton width="400px" height="1rem" borderRadius="0.5rem" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
        </div>
        <div className="glass-panel p-6 rounded-3xl h-[450px]">
          <Skeleton width="100%" height="100%" borderRadius="1.5rem" />
        </div>
      </div>
    );
  }

  const stats = [
    {
      id: 1,
      title: "Total Employees",
      value: employees.length.toString(),
      subtitle: "Active personnel",
      trendUp: true,
      iconBgColor: "bg-violet-50",
      iconColor: "text-violet-600",
      icon: Users,
    },
    {
      id: 2,
      title: "Present Today",
      value: ((attendanceStats?.Present || 0) + (attendanceStats?.WFH || 0) + (attendanceStats?.Late || 0) + (attendanceStats?.HalfDay || 0)).toString(),
      subtitle: "attendance count",
      trendUp: true,
      iconBgColor: "bg-emerald-50",
      iconColor: "text-emerald-600",
      icon: UserCheck,
    },
    {
      id: 3,
      title: "Absent Today",
      value: (employees.length - ((attendanceStats?.Present || 0) + (attendanceStats?.WFH || 0) + (attendanceStats?.Late || 0) + (attendanceStats?.HalfDay || 0) + (attendanceStats?.Leave || 0))).toString(),
      subtitle: "not checked in",
      trendUp: false,
      iconBgColor: "bg-rose-50",
      iconColor: "text-rose-600",
      icon: UserX,
    },
    {
      id: 4,
      title: "Work From Home",
      value: (attendanceStats?.WFH || 0).toString(),
      subtitle: "remote work",
      trendUp: true,
      iconBgColor: "bg-fuchsia-50",
      iconColor: "text-fuchsia-600",
      icon: Home,
    },
  ];

  return (
    <div className="pb-8">
      {/* Today's Birthday & Anniversary Toast Notifications */}
      {celebrations.length > 0 && !isDismissed && (
        <div className="fixed top-6 left-1/2 -translate-x-1/2 z-[9999] w-full max-w-md px-4 pointer-events-none animate-in slide-in-from-top-10 fade-in duration-500">
          <div className="pointer-events-auto relative overflow-hidden bg-white/85 backdrop-blur-2xl border border-pink-100/50 rounded-3xl p-5 shadow-[0_20px_50px_rgba(219,39,119,0.15)] flex flex-col gap-4">
            {/* Top decorative glow */}
            <div className="absolute top-0 left-0 right-0 h-[3px] bg-gradient-to-r from-pink-500 via-amber-400 to-purple-600" />
            
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-gradient-to-tr from-pink-500 to-rose-500 rounded-2xl shadow-lg shadow-pink-200 text-white animate-pulse">
                  <Gift className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-gray-800 tracking-tight">Today's Celebrations! 🎉</h3>
                  <p className="text-xs font-bold text-pink-600">Don't forget to wish them!</p>
                </div>
              </div>
              <button 
                onClick={handleDismiss}
                className="p-1.5 hover:bg-gray-100 rounded-xl transition-all duration-300 group cursor-pointer"
              >
                <X className="w-4 h-4 text-gray-400 group-hover:text-gray-700" />
              </button>
            </div>

            <div className="flex flex-col gap-2 max-h-[220px] overflow-y-auto pr-1">
              {celebrations.map((item) => (
                <div 
                  key={item.id} 
                  className="flex items-center gap-3 p-3 rounded-2xl bg-gradient-to-r from-pink-50/50 to-purple-50/50 border border-pink-100/30 hover:border-pink-200 transition-all duration-300"
                >
                  <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-purple-500 to-pink-500 flex items-center justify-center text-white text-sm font-black shadow-md">
                    {item.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="text-[14px] font-extrabold text-gray-800 truncate">{item.name}</h4>
                    <p className="text-[11px] text-gray-500 font-bold truncate">
                      {item.role} • {item.department}
                    </p>
                  </div>
                  <div className="shrink-0 flex flex-col items-end gap-0.5">
                    {item.type === 'birthday' ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-black bg-pink-100 text-pink-700 shadow-sm shadow-pink-100/50">
                        🎂 Birthday
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-black bg-purple-100 text-purple-700 shadow-sm shadow-purple-100/50">
                        🚀 {item.years}{getOrdinalSuffix(item.years)} Anniversary
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Buttons removed */}
          </div>
        </div>
      )}

      {/* Header Section */}
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-gray-900">Dashboard</h2>
        <p className="text-gray-500 mt-1">Welcome back! Here's your attendance overview.</p>
      </div>

      <ErrorBanner
        title="Failed to load dashboard data"
        message={attendanceError || employeesError}
        onRetry={handleRetry}
      />

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {stats.map((stat) => (
          <StatCard key={stat.id} {...stat} />
        ))}
      </div>

      {/* Middle Section: Chart & Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-3 h-[450px]">
          <AttendanceChart
            data={reportSummary.attendanceTrends}
            isLoading={reportLoading}
            onRangeChange={handleRangeChange}
          />
        </div>
      </div>

      {/* Bottom Section: Quick Actions */}
      <QuickActions />
    </div>
  );
}
