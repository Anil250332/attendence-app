import { cn } from "../../lib/utils";

export default function StatCard({ 
  icon: Icon, 
  iconBgColor, 
  iconColor,
  trend, 
  trendValue, 
  trendUp, 
  value, 
  title, 
  subtitle 
}) {
  return (
    <div className="glass-panel rounded-3xl p-6 relative overflow-hidden group hover:shadow-xl hover:shadow-violet-500/10 transition-all duration-300 transform hover:-translate-y-1">
      <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-white/40 to-white/0 rounded-bl-full opacity-50 pointer-events-none transition-transform group-hover:scale-110"></div>
      <div className="flex justify-between items-start mb-4 relative z-10">
        <div className={cn("p-3 rounded-xl", iconBgColor, iconColor)}>
          <Icon size={24} />
        </div>
        <div className="flex items-center gap-1 font-medium text-sm">
          {trend && <span className={trendUp ? "text-green-500" : "text-gray-500"}>{trend}</span>}
          <span className={trendUp ? "text-green-600 font-semibold" : "text-gray-700"}>{trendValue}</span>
        </div>
      </div>
      <div className="relative z-10">
        <h3 className="text-3xl font-bold text-gray-900 mb-1">{value}</h3>
        <p className="text-sm font-semibold text-gray-800">{title}</p>
        <p className="text-xs text-gray-500 mt-1">{subtitle}</p>
      </div>
    </div>
  );
}
