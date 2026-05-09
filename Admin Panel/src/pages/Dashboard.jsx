import { useEffect } from "react";
import { Users, UserCheck, UserX, Home, ArrowUpRight, Activity } from "lucide-react";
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
  
  const refreshData = (params = {}) => {
    const today = new Date().toISOString().split('T')[0];
    dispatch(fetchAttendance({ date: today }));
    dispatch(fetchEmployees());
    // By default, fetch summary with default params (30 days)
    dispatch(fetchReportSummary(params));
  };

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
  }, [dispatch]);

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
      trend: <ArrowUpRight size={16} />,
      trendValue: "Total",
      trendUp: true,
      iconBgColor: "bg-violet-50",
      iconColor: "text-violet-600",
      icon: Users,
    },
    {
      id: 2,
      title: "Present Today",
      value: ((attendanceStats?.Present || 0) + (attendanceStats?.WFH || 0)).toString(),
      subtitle: "attendance count",
      trend: <Activity size={16} />,
      trendValue: attendanceStats?.Present > 0 ? "Live" : "N/A",
      trendUp: true,
      iconBgColor: "bg-emerald-50",
      iconColor: "text-emerald-600",
      icon: UserCheck,
    },
    {
      id: 3,
      title: "Absent Today",
      value: (attendanceStats?.Absent || 0).toString(),
      subtitle: "not checked in",
      trend: <ArrowUpRight size={16} />,
      trendValue: "Today",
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
      trend: <Activity size={16} />,
      trendValue: "Remote",
      trendUp: true,
      iconBgColor: "bg-fuchsia-50",
      iconColor: "text-fuchsia-600",
      icon: Home,
    },
  ];

  return (
    <div className="pb-8">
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
