import { useState, useEffect } from "react";
import { Save, Clock, Calendar, Check, X, Loader2 } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { fetchSettings, updateSettings } from "../redux/slices/settingsSlice";
import { cn } from "../lib/utils";
import ErrorBanner from "../components/common/ErrorBanner";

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

function buildInitialLeavePolicies(serverSettings) {
  const leaveTypes = serverSettings?.leave_types;

  if (Array.isArray(leaveTypes) && leaveTypes.length > 0) {
    const colors = ["bg-rose-500", "bg-blue-500", "bg-emerald-500", "bg-amber-500", "bg-fuchsia-500", "bg-indigo-500"];
    return leaveTypes.map((t, idx) => ({
      id: idx + 1,
      name: t?.name || `Leave ${idx + 1}`,
      days: Number(t?.days ?? 0),
      color: colors[idx % colors.length],
    }));
  }

  return [
    { id: 1, name: "Sick Leave", days: 12, color: "bg-rose-500" },
    { id: 2, name: "Casual Leave", days: 15, color: "bg-blue-500" },
  ];
}

export default function Settings() {
  const dispatch = useDispatch();
  const { data: serverSettings, loading, error } = useSelector((state) => state.settings);

  useEffect(() => {
    dispatch(fetchSettings());
  }, [dispatch]);

  const hasServerSettings = Boolean(serverSettings?.office_timings);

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
  const [attendanceRules, setAttendanceRules] = useState(() => buildInitialAttendanceRules(serverSettings));
  const [leavePolicies, setLeavePolicies] = useState(() => buildInitialLeavePolicies(serverSettings));
  const [editingPolicyId, setEditingPolicyId] = useState(null);
  const [editValue, setEditValue] = useState("");

  const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

  const handleEditClick = (policy) => {
    setEditingPolicyId(policy.id);
    setEditValue(policy.days);
  };

  const handleSaveEdit = (id) => {
    setLeavePolicies(policies => 
      policies.map(p => p.id === id ? { ...p, days: parseInt(editValue) || 0 } : p)
    );
    setEditingPolicyId(null);
  };

  const handleCancelEdit = () => {
    setEditingPolicyId(null);
  };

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
      leave_types: leavePolicies.map(p => ({ name: p.name, days: p.days }))
    });

    if (!result.error) {
      alert("Settings saved successfully!");
    }
  };



  const TimeInput = ({ label, value, onChange }) => {
    // Helper to split 24h time "HH:mm" into {h12, m, ampm}
    const parseTime = (timeStr) => {
      if (!timeStr) return { h: "09", m: "00", ampm: "AM" };
      const [h24, m] = timeStr.split(':');
      const hour = parseInt(h24);
      const ampm = hour >= 12 ? 'PM' : 'AM';
      const h12 = (hour % 12 || 12).toString().padStart(2, '0');
      return { h: h12, m, ampm };
    };

    const { h, m, ampm } = parseTime(value);

    const updateTime = (newH, newM, newAmpm) => {
      let h24 = parseInt(newH);
      if (newAmpm === 'PM' && h24 < 12) h24 += 12;
      if (newAmpm === 'AM' && h24 === 12) h24 = 0;
      const time24 = `${h24.toString().padStart(2, '0')}:${newM}`;
      onChange(time24);
    };

    return (
      <div className="space-y-1.5">
        <label className="block text-xs font-semibold text-gray-500">{label}</label>
        <div className="flex items-center gap-1 bg-white/50 border border-gray-200/60 rounded-xl p-1 shadow-sm">
          <select 
            value={h}
            onChange={(e) => updateTime(e.target.value, m, ampm)}
            className="bg-transparent text-sm font-bold text-gray-900 focus:outline-none px-2 py-2 cursor-pointer hover:bg-gray-100 rounded-lg"
          >
            {Array.from({ length: 12 }, (_, i) => (i + 1).toString().padStart(2, '0')).map(v => (
              <option key={v} value={v}>{v}</option>
            ))}
          </select>
          <span className="text-gray-400 font-bold">:</span>
          <select 
            value={m}
            onChange={(e) => updateTime(h, e.target.value, ampm)}
            className="bg-transparent text-sm font-bold text-gray-900 focus:outline-none px-2 py-2 cursor-pointer hover:bg-gray-100 rounded-lg"
          >
            {Array.from({ length: 60 }, (_, i) => i.toString().padStart(2, '0')).map(v => (
              <option key={v} value={v}>{v}</option>
            ))}
          </select>
          <button 
            type="button"
            onClick={() => updateTime(h, m, ampm === 'AM' ? 'PM' : 'AM')}
            className={cn(
              "text-[10px] font-black px-2 py-2 rounded-lg transition-all",
              ampm === 'AM' ? "bg-blue-100 text-blue-700" : "bg-purple-100 text-purple-700"
            )}
          >
            {ampm}
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="pb-8 space-y-6">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Settings</h2>
          <p className="text-gray-500 mt-1">Configure system settings and attendance rules</p>
        </div>
        <button 
          onClick={handleSaveAll}
          disabled={loading}
          className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-xl text-sm font-semibold shadow-md shadow-blue-500/20 transition-all flex items-center gap-2 disabled:opacity-70"
        >
          {loading ? <Loader2 className="animate-spin" size={18} /> : <Save size={18} />}
          {loading ? "Saving..." : "Save Changes"}
        </button>
      </div>

      <ErrorBanner
        title="Failed to load/save settings"
        message={error}
        onRetry={onRetry}
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left Column */}
        <div className="space-y-6">
          {/* Attendance Rules Card */}
          <div className="glass-panel rounded-3xl p-6 md:p-8">
            <div className="flex items-center gap-4 mb-6">
              <div className="h-12 w-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-100 shrink-0">
                <Clock size={24} />
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-900">Attendance Rules</h3>
                <p className="text-sm text-gray-500">Set office timing and late policies</p>
              </div>
            </div>

            <div className="space-y-6">
              <div>
                <label className="block text-sm font-bold text-gray-900 mb-3">Office Timing</label>
                <div className="grid grid-cols-2 gap-4">
                  <TimeInput 
                    label="Start Time"
                    value={attendanceRules.startTime}
                    onChange={(val) => setAttendanceRules({...attendanceRules, startTime: val})}
                  />
                  <TimeInput 
                    label="End Time"
                    value={attendanceRules.endTime}
                    onChange={(val) => setAttendanceRules({...attendanceRules, endTime: val})}
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-900 mb-2">Late Mark Threshold (minutes)</label>
                <input 
                  type="number" 
                  value={attendanceRules.lateThreshold || 0}
                  onChange={(e) => setAttendanceRules({...attendanceRules, lateThreshold: parseInt(e.target.value) || 0})}
                  className="w-full border border-gray-200/60 rounded-xl px-4 py-3 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white/50 shadow-sm mb-1"
                />
                <p className="text-xs text-gray-500">Mark employee late if check-in is after this duration</p>
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-900 mb-2">Half Day Hours</label>
                <input 
                  type="number" 
                  value={attendanceRules.halfDayHours || 0}
                  onChange={(e) => setAttendanceRules({...attendanceRules, halfDayHours: parseInt(e.target.value) || 0})}
                  className="w-full border border-gray-200/60 rounded-xl px-4 py-3 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white/50 shadow-sm mb-1"
                />
                <p className="text-xs text-gray-500">Minimum hours required for half-day attendance</p>
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-900 mb-3">Working Days</label>
                <div className="flex flex-wrap gap-2">
                  {days.map((day) => (
                    <button
                      key={day}
                      onClick={() => toggleDay(day)}
                      className={cn(
                        "px-4 py-2 rounded-xl text-sm font-bold transition-all",
                        attendanceRules.workingDays.includes(day)
                          ? "bg-blue-600 text-white shadow-md shadow-blue-500/20"
                          : "bg-gray-100 text-gray-500 hover:bg-gray-200"
                      )}
                    >
                      {day}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

         
        </div>

        {/* Right Column */}
        <div>
          {/* Leave Policies Card */}
          <div className="glass-panel rounded-3xl p-6 md:p-8">
            <div className="flex items-center gap-4 mb-6">
              <div className="h-12 w-12 rounded-full bg-fuchsia-50 text-fuchsia-600 flex items-center justify-center border border-fuchsia-100 shrink-0">
                <Calendar size={24} />
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-900">Leave Policies</h3>
                <p className="text-sm text-gray-500">Configure leave types and limits</p>
              </div>
            </div>

            <div className="space-y-3">
              {leavePolicies.map((policy) => (
                <div key={policy.id} className="flex items-center justify-between p-4 rounded-2xl border border-gray-100 bg-gray-50/50 hover:bg-gray-50 transition-colors">
                  <div className="flex items-start gap-3">
                    <div className={cn("mt-1.5 w-1.5 h-1.5 rounded-full shrink-0", policy.color)}></div>
                    <div>
                      <h4 className="text-sm font-bold text-gray-900">{policy.name}</h4>
                      {editingPolicyId === policy.id ? (
                        <div className="flex items-center gap-2 mt-1">
                          <input 
                            type="number" 
                            value={editValue}
                            onChange={(e) => setEditValue(e.target.value)}
                            className="w-16 border-2 border-blue-500 rounded-lg px-2 py-1 text-sm font-semibold text-gray-900 focus:outline-none"
                            autoFocus
                          />
                          <span className="text-xs font-medium text-gray-500">days per year</span>
                        </div>
                      ) : (
                        <p className="text-xs font-medium text-gray-500">{policy.days} days per year</p>
                      )}
                    </div>
                  </div>
                  {editingPolicyId === policy.id ? (
                    <div className="flex items-center gap-2">
                      <button 
                        onClick={() => handleSaveEdit(policy.id)}
                        className="text-emerald-600 hover:bg-emerald-50 p-1.5 rounded-lg transition-colors"
                      >
                        <Check size={18} strokeWidth={3} />
                      </button>
                      <button 
                        onClick={handleCancelEdit}
                        className="text-rose-600 hover:bg-rose-50 p-1.5 rounded-lg transition-colors"
                      >
                        <X size={18} strokeWidth={3} />
                      </button>
                    </div>
                  ) : (
                    <button 
                      onClick={() => handleEditClick(policy)}
                      className="text-sm font-bold text-blue-600 hover:text-blue-700 transition-colors px-3 py-1.5 rounded-lg hover:bg-blue-50"
                    >
                      Edit
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

     

    </div>
  );
}
