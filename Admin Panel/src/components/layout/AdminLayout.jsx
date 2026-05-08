import { Navigate, Outlet } from "react-router-dom";
import { useSelector } from "react-redux";
import { useEffect, useState } from "react";
import Sidebar from "./Sidebar";
import Header from "./Header";
import { socketService } from "../../lib/socket";
import { Bell, X } from "lucide-react";

export default function AdminLayout() {
  const { token, admin } = useSelector((state) => state.auth);
  const [notification, setNotification] = useState(null);

  useEffect(() => {
    const handleNotif = (data) => {
      console.log('[Socket] Received notification in AdminLayout:', data);
      setNotification(data);
      setTimeout(() => setNotification(null), 5000);
    };

    if (token && admin) {
      const normalizedRole = admin.role?.toLowerCase();
      const socketRole = (normalizedRole === 'super admin' || normalizedRole === 'admin') ? 'admin' : 'manager';
      socketService.connect(admin.id, socketRole);
      socketService.onNotification(handleNotif);
    }

    return () => {
      socketService.offNotification(handleNotif);
    };
  }, [token, admin]);

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="flex h-screen bg-transparent overflow-hidden font-sans relative">
      <Sidebar />
      
      {/* Real-time Notification Toast */}
      {notification && (
        <div className="fixed top-20 right-6 z-[100] animate-in fade-in slide-in-from-top-4 duration-300">
          <div className="bg-white/80 backdrop-blur-xl border border-white/20 rounded-2xl p-4 shadow-2xl flex items-start gap-4 min-w-[320px] max-w-[400px]">
            <div className="p-2 bg-indigo-500 rounded-xl shadow-lg shadow-indigo-200">
              <Bell className="w-5 h-5 text-white" />
            </div>
            <div className="flex-1">
              <h4 className="text-sm font-semibold text-slate-800">Notification</h4>
              <p className="text-sm text-slate-600 mt-1">{notification.message}</p>
            </div>
            <button 
              onClick={() => setNotification(null)}
              className="p-1 hover:bg-slate-100 rounded-lg transition-colors"
            >
              <X className="w-4 h-4 text-slate-400" />
            </button>
          </div>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden relative">
        <Header />
        {/* Subtle decorative background blur */}
        <div className="absolute top-[-10%] left-[-10%] w-96 h-96 bg-purple-400 rounded-full mix-blend-multiply filter blur-3xl opacity-20 pointer-events-none"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-96 h-96 bg-indigo-400 rounded-full mix-blend-multiply filter blur-3xl opacity-20 pointer-events-none"></div>
        
        <main className="flex-1 overflow-y-auto p-8 relative">
          <div className="mx-auto max-w-7xl">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
