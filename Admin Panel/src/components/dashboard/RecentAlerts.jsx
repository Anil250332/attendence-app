import { AlertTriangle, Clock, Edit3, ArrowUpRight } from "lucide-react";

export default function RecentAlerts() {
  const alerts = [
    {
      id: 2,
      type: "warning",
      icon: Clock,
      title: "Missing check-outs",
      subtitle: "3 employees",
      time: "1d ago",
      bgClass: "bg-yellow-50/50",
      borderClass: "border-l-yellow-400",
      iconColor: "text-yellow-500",
    },
    {
      id: 3,
      type: "info",
      icon: Edit3,
      title: "Attendance edited",
      subtitle: "Sarah Johnson",
      time: "3h ago",
      bgClass: "bg-blue-50/50",
      borderClass: "border-l-blue-500",
      iconColor: "text-blue-500",
    },
  ];

  return (
    <div className="glass-panel p-6 rounded-3xl flex flex-col h-[400px] relative overflow-hidden">
      <div className="mb-4 relative z-10">
        <h3 className="text-lg font-bold text-gray-900">Recent Alerts</h3>
        <p className="text-sm text-gray-500">Requires your attention</p>
      </div>

      <div className="flex-1 flex flex-col gap-3 overflow-y-auto pr-2">
        {alerts.map((alert) => {
          const Icon = alert.icon;
          return (
            <div
              key={alert.id}
              className={`flex items-start gap-4 p-4 rounded-2xl border border-white/50 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden group bg-white/60 shrink-0`}
            >
              <div className={`absolute top-0 left-0 bottom-0 w-1 ${alert.iconColor.replace('text-', 'bg-')}`}></div>
              <div className={`mt-0.5 ${alert.iconColor} z-10`}>
                <Icon size={18} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-gray-900 truncate">
                  {alert.title}
                </p>
                <p className="text-xs text-gray-600 mt-1 truncate">{alert.subtitle}</p>
                <p className="text-xs text-gray-400 mt-1">{alert.time}</p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-4 pt-2">
        <button className="flex items-center gap-1 text-sm font-semibold text-blue-600 hover:text-blue-700 transition-colors">
          View all alerts
          <ArrowUpRight size={16} />
        </button>
      </div>
    </div>
  );
}
