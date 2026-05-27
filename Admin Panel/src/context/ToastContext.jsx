import { createContext, useContext, useState, useCallback } from 'react';
import { CheckCircle2, XCircle, AlertCircle, Info, X } from 'lucide-react';
import { cn } from '../lib/utils';

const ToastContext = createContext(null);

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);

  const showToast = useCallback((message, type = 'success') => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, message, type }]);

    // Auto remove after 4 seconds
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  const removeToast = (id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const toast = {
    success: (msg) => showToast(msg, 'success'),
    error: (msg) => showToast(msg, 'error'),
    info: (msg) => showToast(msg, 'info'),
    warning: (msg) => showToast(msg, 'warning'),
  };

  return (
    <ToastContext.Provider value={toast}>
      {children}
      {/* Toast Container */}
      <div className="fixed top-6 right-6 z-9999 flex flex-col gap-3 pointer-events-none">
        {toasts.map((t) => (
          <ToastItem key={t.id} {...t} onClear={() => removeToast(t.id)} />
        ))}
      </div>
    </ToastContext.Provider>
  );
};

const ToastItem = ({ message, type, onClear }) => {
  const icons = {
    success: <CheckCircle2 size={18} className="text-emerald-500" />,
    error: <XCircle size={18} className="text-rose-500" />,
    warning: <AlertCircle size={18} className="text-amber-500" />,
    info: <Info size={18} className="text-blue-500" />,
  };

  const bgStyles = {
    success: "border-emerald-100/50 bg-white/70 shadow-emerald-500/5",
    error: "border-rose-100/50 bg-white/70 shadow-rose-500/5",
    warning: "border-amber-100/50 bg-white/70 shadow-amber-500/5",
    info: "border-blue-100/50 bg-white/70 shadow-blue-500/5",
  };

  return (
    <div className={cn(
      "pointer-events-auto flex items-center gap-3 min-w-[300px] max-w-md p-4 rounded-2xl border backdrop-blur-xl shadow-2xl animate-in slide-in-from-right-10 fade-in duration-500 group overflow-hidden relative",
      bgStyles[type]
    )}>
      {/* Glossy Progress Bar Effect */}
      <div className={cn(
        "absolute bottom-0 left-0 h-1 bg-current opacity-20 animate-out fade-out duration-4000 transition-all",
        type === 'success' && 'bg-emerald-500',
        type === 'error' && 'bg-rose-500',
        type === 'warning' && 'bg-amber-500',
        type === 'info' && 'bg-blue-500'
      )} style={{ width: '100%', animation: 'toast-progress 4s linear forwards' }} />

      <div className="shrink-0 p-2 bg-white rounded-xl shadow-sm">
        {icons[type]}
      </div>
      
      <div className="flex-1 min-w-0">
        <p className="text-[13px] font-black text-gray-800 leading-tight">
          {message}
        </p>
      </div>

      <button 
        onClick={onClear}
        className="shrink-0 p-1.5 hover:bg-black/5 rounded-lg transition-colors text-gray-300 hover:text-gray-900"
      >
        <X size={14} strokeWidth={3} />
      </button>

      <style dangerouslySetInnerHTML={{ __html: `
        @keyframes toast-progress {
          from { width: 100%; }
          to { width: 0%; }
        }
      `}} />
    </div>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast must be used within ToastProvider');
  return context;
};
