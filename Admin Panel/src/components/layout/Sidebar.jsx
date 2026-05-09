import { Link, useLocation, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { logout } from "../../redux/slices/authSlice";
import {
  LayoutDashboard,
  FileText,
  FileBox,
  Users,
  BarChart3,
  ClipboardList,
  CircleDollarSign,
  ShieldAlert,
  UserCog,
  Settings,
  LogOut,
} from "lucide-react";
import { cn } from "../../lib/utils";

const navItems = [
  { name: "Dashboard", href: "/", icon: LayoutDashboard },
  { name: "Attendance Control", href: "/attendance", icon: FileText, permission: "attendance" },
  { name: "Leave Management", href: "/leaves", icon: FileBox, permission: "leaves" },
  { name: "Employees", href: "/employees", icon: Users, permission: "employees" },
  { name: "Reports", href: "/reports", icon: BarChart3, permission: "reports" },
  { name: "Daily Reports", href: "/daily-reports", icon: ClipboardList, permission: "reports" },
  { name: "Salary", href: "/salary", icon: CircleDollarSign, permission: "salary" },
  { name: "Audit Logs", href: "/audit", icon: ShieldAlert, permission: "audit" },
  { name: "Admin Management", href: "/admins", icon: UserCog, permission: "admins" },
  { name: "Settings", href: "/settings", icon: Settings, permission: "settings" },
];

export default function Sidebar() {
  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { admin } = useSelector((state) => state.auth);

  const handleLogout = async () => {
    await dispatch(logout());
    navigate("/login");
  };

  return (
    <div className="flex flex-col w-64 glass-panel border-r border-white/50 h-screen overflow-y-auto relative z-20">
      {/* Logo Area */}
      <div className="p-6 border-b border-white/20 flex items-center justify-center">
        <img 
          src="/logo.png" 
          alt="AdRyter Logo" 
          className="h-10 object-contain drop-shadow-sm"
        />
      </div>

      {/* Navigation */}
      <nav className="flex-1 py-4 px-3 flex flex-col gap-1">
        {navItems
          .filter(item => {
            if (!item.permission) return true; // Always show Dashboard
            if (admin?.role === 'Super Admin') return true;
            return admin?.permissions?.includes(item.permission);
          })
          .map((item) => {
            const isActive = location.pathname === item.href;
            return (
              <Link
                key={item.name}
                to={item.href}
                className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 group relative overflow-hidden",
                  isActive
                    ? "text-violet-700 bg-white/60 shadow-sm"
                    : "text-gray-600 hover:bg-white/40 hover:text-gray-900"
                )}
              >
                {isActive && (
                  <div className="absolute left-0 top-0 bottom-0 w-1 bg-gradient-to-b from-violet-500 to-fuchsia-500 rounded-r-full" />
                )}
                <item.icon
                  size={20}
                  className={cn(
                    "transition-colors",
                    isActive ? "text-violet-600" : "text-gray-400 group-hover:text-violet-500"
                  )}
                />
                {item.name}
              </Link>
            );
          })}
      </nav>

      {/* Footer Info */}
      <div className="p-4 border-t border-white/20 mt-auto m-4 bg-white/40 rounded-2xl backdrop-blur-md flex flex-col gap-3">
        <div>
          <p className="text-xs text-gray-500 mb-1">Logged in as</p>
          <p className="text-sm font-semibold text-gray-900">{admin?.name || "Admin User"}</p>
        </div>
        <button 
          onClick={handleLogout}
          className="flex items-center gap-2 px-3 py-2 bg-red-50/50 hover:bg-red-50 text-red-600 rounded-xl text-xs font-bold transition-all border border-red-100/50 w-full"
        >
          <LogOut size={16} />
          Logout
        </button>
      </div>
    </div>
  );
}
