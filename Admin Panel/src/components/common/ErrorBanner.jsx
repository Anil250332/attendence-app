import { AlertCircle, RefreshCw } from "lucide-react";

export default function ErrorBanner({
  title = "Something went wrong",
  message,
  onRetry,
  className = "",
}) {
  if (!message) return null;

  return (
    <div
      className={
        "mb-6 rounded-2xl border border-red-100 bg-red-50/70 backdrop-blur-sm p-4 text-red-700 " +
        className
      }
      role="alert"
    >
      <div className="flex items-start gap-3">
        <div className="mt-0.5 shrink-0">
          <AlertCircle size={18} />
        </div>
        <div className="flex-1">
          <p className="text-sm font-bold text-red-800">{title}</p>
          <p className="mt-1 text-sm font-medium text-red-700/90 break-words">{message}</p>
        </div>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-2 rounded-xl border border-red-200 bg-white/60 px-3 py-2 text-xs font-bold text-red-700 hover:bg-white transition-colors"
          >
            <RefreshCw size={14} />
            Retry
          </button>
        )}
      </div>
    </div>
  );
}
