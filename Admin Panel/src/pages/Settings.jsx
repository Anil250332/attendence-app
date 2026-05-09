import { useState, useEffect } from "react";
import { Save, Clock, Loader2, ShieldCheck } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { fetchSettings, updateSettings } from "../redux/slices/settingsSlice";
import { cn } from "../lib/utils";
import ErrorBanner from "../components/common/ErrorBanner";
import Skeleton from "../components/common/Skeleton";
import { useToast } from "../context/ToastContext";

function buildInitialAttendanceRules(serverSettings) {
  const office = serverSettings?.office_timings;
  return {
    startTime: office?.open || "09:00",
    endTime: office?.close || "18:00",
    lateThreshold: office?.late_threshold ?? 15,
    halfDayHours: office?.half_day_hours ?? 4,
    workingDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
  };
}

export default function Settings() {
  const dispatch = useDispatch();
  const { data: serverSettings, loading, error } = useSelector((state) => state.settings);

  useEffect(() => {
    dispatch(fetchSettings());
  }, [dispatch]);

  const hasServerSettings = Boolean(serverSettings?.office_timings);

  if (loading && !hasServerSettings) {
    return (
      <div className="max-w-xl mx-auto py-10">
        <Skeleton width="100%" height="300px" borderRadius="1.5rem" />
      </div>
    );
  }

  return (
    <SettingsForm
      key={hasServerSettings ? "ready" : "loading"}
      serverSettings={serverSettings}
      loading={loading}
      error={error}
      onRetry={() => dispatch(fetchSettings())}
      onSave={(payload) => dispatch(updateSettings(payload))}
    />
  );
}

function SettingsForm({ serverSettings, loading, error, onRetry, onSave }) {
  const toast = useToast();
  const [attendanceRules, setAttendanceRules] = useState(() => buildInitialAttendanceRules(serverSettings));
  const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

  const toggleDay = (day) => {
    setAttendanceRules(prev => ({
      ...prev,
      workingDays: prev.workingDays.includes(day)
        ? prev.workingDays.filter(d => d !== day)
        : [...prev.workingDays, day]
    }));
  };

  const handleSaveAll = async () => {
    const result = await onSave({
      office_timings: {
        open: attendanceRules.startTime,
        close: attendanceRules.endTime,
        late_threshold: attendanceRules.lateThreshold,
        half_day_hours: attendanceRules.halfDayHours
      },
      leave_types: serverSettings?.leave_types || []
    });

    if (!result.error) {
      toast.success("Settings updated and applied across the system!");
    } else {
      toast.error("Failed to save settings. Please try again.");
    }
  };

  const TimeSelect = ({ value, onChange }) => {
    const [h, m] = value.split(':');
    const hour24 = parseInt(h);
    const ampm = hour24 >= 12 ? 'PM' : 'AM';
    const hour12 = (hour24 % 12 || 12).toString().padStart(2, '0');

    const update = (newH12, newM, newAmpm) => {
      let h24 = parseInt(newH12);
      if (newAmpm === 'PM' && h24 < 12) h24 += 12;
      if (newAmpm === 'AM' && h24 === 12) h24 = 0;
      onChange(`${h24.toString().padStart(2, '0')}:${newM}`);
    };

    return (
      <div className="flex items-center gap-2 bg-white border border-gray-200 rounded-lg p-1 shadow-sm">
        <select value={hour12} onChange={(e) => update(e.target.value, m, ampm)} className="bg-transparent text-sm font-black px-1.5 outline-none text-gray-900">
          {Array.from({ length: 12 }, (_, i) => (i + 1).toString().padStart(2, '0')).map(v => <option key={v} value={v}>{v}</option>)}
        </select>
        <span className="text-gray-400 font-bold">:</span>
        <select value={m} onChange={(e) => update(hour12, e.target.value, ampm)} className="bg-transparent text-sm font-black px-1.5 outline-none text-gray-900">
          {Array.from({ length: 60 }, (_, i) => i.toString().padStart(2, '0')).map(v => <option key={v} value={v}>{v}</option>)}
        </select>
        <button 
          onClick={() => update(hour12, m, ampm === 'AM' ? 'PM' : 'AM')} 
          className={cn(
            "text-[10px] font-black px-2 py-1 rounded-md uppercase transition-all shadow-sm", 
            ampm === 'AM' ? "bg-indigo-600 text-white" : "bg-fuchsia-600 text-white"
          )}
        >
          {ampm}
        </button>
      </div>
    );
  };

  return (
    <div className="max-w-xl mx-auto py-8 px-4 animate-in fade-in slide-in-from-top-2 duration-500">
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-3">
          <ShieldCheck className="text-gray-900" size={24} strokeWidth={2.5} />
          <h2 className="text-xl font-black text-gray-900 uppercase tracking-tight">System Config</h2>
        </div>
        <button 
          onClick={handleSaveAll} 
          disabled={loading}
          className="bg-gray-900 hover:bg-black text-white px-6 py-2.5 rounded-xl text-xs font-black uppercase tracking-[0.2em] shadow-xl shadow-gray-200 transition-all active:scale-95 disabled:opacity-50 flex items-center gap-2"
        >
          {loading ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
          {loading ? "Syncing" : "Save Settings"}
        </button>
      </div>

      <ErrorBanner title="Error" message={error} onRetry={onRetry} />

      <div className="bg-white rounded-[2.5rem] border-2 border-gray-100 shadow-2xl shadow-gray-200/40 overflow-hidden">
        <div className="p-8 space-y-8">
          
          <div className="space-y-5">
            <h3 className="text-[11px] font-black text-indigo-600 uppercase tracking-[0.25em] flex items-center gap-2">
              <Clock size={14} strokeWidth={3} />
              Attendance Timing
            </h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between bg-gray-50 p-4 rounded-2xl border border-gray-100 group hover:border-indigo-100 transition-all">
                <span className="text-xs font-black text-gray-700 uppercase tracking-wide">Morning Shift (Open)</span>
                <TimeSelect value={attendanceRules.startTime} onChange={(v) => setAttendanceRules({...attendanceRules, startTime: v})} />
              </div>
              <div className="flex items-center justify-between bg-gray-50 p-4 rounded-2xl border border-gray-100 group hover:border-indigo-100 transition-all">
                <span className="text-xs font-black text-gray-700 uppercase tracking-wide">Evening Shift (Close)</span>
                <TimeSelect value={attendanceRules.endTime} onChange={(v) => setAttendanceRules({...attendanceRules, endTime: v})} />
              </div>
            </div>
          </div>

          <div className="h-px bg-gray-100" />

          <div className="space-y-5">
            <h3 className="text-[11px] font-black text-indigo-600 uppercase tracking-[0.25em]">Limits & Thresholds</h3>
            <div className="grid grid-cols-2 gap-5">
              <div className="p-5 bg-gray-50 rounded-2xl border border-gray-100 space-y-3 hover:border-indigo-100 transition-all">
                <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest">Late Mark Limit</p>
                <div className="flex items-center justify-between border-b-2 border-gray-200 pb-1 focus-within:border-indigo-500 transition-colors">
                  <input 
                    type="number" 
                    value={attendanceRules.lateThreshold}
                    onChange={(e) => setAttendanceRules({...attendanceRules, lateThreshold: parseInt(e.target.value) || 0})}
                    className="bg-transparent text-xl font-black text-gray-900 w-16 outline-none"
                  />
                  <span className="text-[10px] font-black text-gray-400 uppercase tracking-tighter">Minutes</span>
                </div>
              </div>
              <div className="p-5 bg-gray-50 rounded-2xl border border-gray-100 space-y-3 hover:border-indigo-100 transition-all">
                <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest">Half-Day Threshold</p>
                <div className="flex items-center justify-between border-b-2 border-gray-200 pb-1 focus-within:border-indigo-500 transition-colors">
                  <input 
                    type="number" 
                    value={attendanceRules.halfDayHours}
                    onChange={(e) => setAttendanceRules({...attendanceRules, halfDayHours: parseInt(e.target.value) || 0})}
                    className="bg-transparent text-xl font-black text-gray-900 w-16 outline-none"
                  />
                  <span className="text-[10px] font-black text-gray-400 uppercase tracking-tighter">Hours</span>
                </div>
              </div>
            </div>
          </div>

          <div className="h-px bg-gray-100" />

          <div className="space-y-5">
            <h3 className="text-[11px] font-black text-indigo-600 uppercase tracking-[0.25em]">Active Working Days</h3>
            <div className="flex flex-wrap gap-2">
              {days.map((day) => (
                <button
                  key={day}
                  onClick={() => toggleDay(day)}
                  className={cn(
                    "flex-1 min-w-[65px] py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all border-2 shadow-sm",
                    attendanceRules.workingDays.includes(day)
                      ? "bg-gray-900 text-white border-gray-900"
                      : "bg-white text-gray-500 border-gray-100 hover:border-indigo-200"
                  )}
                >
                  {day}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
      
      <p className="text-center mt-8 text-[10px] font-black text-gray-400 uppercase tracking-[0.4em]">System Policy Management Panel</p>
    </div>
  );
}
