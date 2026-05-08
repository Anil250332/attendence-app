import { UserPlus, Clock, FileText, ChevronRight } from "lucide-react";
import { useNavigate } from "react-router-dom";

export default function QuickActions() {
  const navigate = useNavigate();

  const actions = [
    {
      id: 1,
      title: "Add Attendance",
      subtitle: "Mark employee attendance",
      icon: UserPlus,
      color: "violet",
      lightBg: "bg-violet-50 text-violet-600",
      iconColor: "text-violet-600",
      path: "/attendance",
    },
    {
      id: 2,
      title: "Leave Requests",
      subtitle: "Review pending requests",
      icon: Clock,
      color: "emerald",
      lightBg: "bg-emerald-50 text-emerald-600",
      iconColor: "text-emerald-600",
      path: "/leaves",
    },
    {
      id: 3,
      title: "Generate Report",
      subtitle: "Export analytics data",
      icon: FileText,
      color: "amber",
      lightBg: "bg-amber-50 text-amber-600",
      iconColor: "text-amber-600",
      path: "/reports",
    },
  ];

  return (
    <div className="mt-12">
      <div className="flex items-center justify-between mb-6 px-1">
        <h3 className="text-xl font-bold text-gray-900">Quick Actions</h3>
        <span className="text-[10px] font-bold text-gray-400 uppercase tracking-[0.2em]">Administrative Tools</span>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {actions.map((action) => {
          const Icon = action.icon;
          return (
            <button
              key={action.id}
              onClick={() => navigate(action.path)}
              className="glass-panel group relative overflow-hidden rounded-[2rem] p-6 text-left transition-all duration-300 hover:shadow-2xl hover:shadow-gray-200 hover:-translate-y-1.5 flex items-center gap-5 border border-white bg-white/50 backdrop-blur-sm active:scale-95"
            >
              <div className={`shrink-0 w-14 h-14 rounded-2xl ${action.lightBg} flex items-center justify-center shadow-sm group-hover:scale-110 transition-transform duration-500`}>
                <Icon size={24} />
              </div>
              
              <div className="flex-1 min-w-0">
                <h4 className="text-base font-bold text-gray-900 mb-0.5 truncate">{action.title}</h4>
                <p className="text-xs font-medium text-gray-500 truncate">{action.subtitle}</p>
              </div>

              <div className="w-8 h-8 rounded-full bg-gray-50 flex items-center justify-center text-gray-300 group-hover:bg-gray-900 group-hover:text-white transition-all duration-300 shadow-sm">
                <ChevronRight size={16} />
              </div>

              {/* Subtle background decoration */}
              <div className="absolute -right-4 -bottom-4 w-20 h-20 bg-gray-900/[0.01] rounded-full blur-xl group-hover:bg-gray-900/[0.03] transition-all"></div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
