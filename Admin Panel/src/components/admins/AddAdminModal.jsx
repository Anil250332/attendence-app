import { useState, useEffect } from "react";
import { X, Eye, EyeOff, Shield, CheckCircle2, Save } from "lucide-react";
import { cn } from "../../lib/utils";
import { useDispatch } from "react-redux";
import { addAdmin, updateAdmin } from "../../redux/slices/adminSlice";
import { useToast } from "../../context/ToastContext";

export default function AddAdminModal({ isOpen, onClose, adminToEdit }) {
  const dispatch = useDispatch();
  const toast = useToast();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [selectedRole, setSelectedRole] = useState("HR Admin");
  const [selectedPermissions, setSelectedPermissions] = useState([]);
  const [formData, setFormData] = useState({ name: "", email: "", password: "", confirmPassword: "" });
  const [errors, setErrors] = useState({});

  // Removed "Manager" role as per user request to avoid confusion and prevent manager access to admin panel
  const roles = ["Super Admin", "HR Admin", "Finance Admin"];
  
  const permissionsList = [
    { id: "employees", title: "Employee Management", desc: "Add/edit employee records" },
    { id: "attendance", title: "Attendance Control", desc: "Manage attendance records" },
    { id: "leaves", title: "Leave Management", desc: "Approve/reject leave requests" },
    { id: "salary", title: "Salary Management", desc: "View and manage payroll" },
    { id: "admins", title: "Admin Management", desc: "Manage admin users" },
    { id: "reports", title: "Reports", desc: "Generate and view reports" },
    { id: "audit", title: "Audit Logs", desc: "View system audit trails" },
    { id: "settings", title: "Settings", desc: "Modify system settings" },
  ];

  const rolePresets = {
    "Super Admin": ["employees", "attendance", "leaves", "salary", "admins", "reports", "audit", "settings"],
    "HR Admin": ["employees", "leaves", "reports", "audit"],
    "Finance Admin": ["salary", "reports", "audit"]
  };

  useEffect(() => {
    setSelectedPermissions(rolePresets[selectedRole] || []);
  }, [selectedRole]);

  useEffect(() => {
    if (isOpen) {
      setErrors({});
      if (adminToEdit) {
        setFormData({
          name: adminToEdit.name || "",
          email: adminToEdit.email || "",
          password: "",
          confirmPassword: ""
        });
        // If it was a manager, downgrade to HR Admin for UI consistency or keep as is if it's super
        setSelectedRole(roles.includes(adminToEdit.role) ? adminToEdit.role : "HR Admin");
        setSelectedPermissions(adminToEdit.permissions || []);
      } else {
        setFormData({ name: "", email: "", password: "", confirmPassword: "" });
        setSelectedRole("HR Admin");
        setSelectedPermissions(rolePresets["HR Admin"]);
      }
    }
  }, [isOpen, adminToEdit]);

  if (!isOpen) return null;

  const togglePermission = (id) => {
    setSelectedPermissions(prev =>
      prev.includes(id) ? prev.filter(p => p !== id) : [...prev, id]
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrors({});

    const newErrors = {};
    if (!formData.name) newErrors.name = "Name is required";
    if (!formData.email) newErrors.email = "Email is required";
    
    if (!adminToEdit) {
      if (!formData.password) newErrors.password = "Password is required";
      if (formData.password !== formData.confirmPassword) newErrors.confirmPassword = "Passwords do not match";
    } else if (formData.password && formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = "Passwords do not match";
    }

    if (selectedPermissions.length === 0) newErrors.permissions = "Select at least one permission";

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    const payload = {
      name: formData.name,
      email: formData.email,
      role: selectedRole,
      permissions: selectedPermissions,
      status: "Active"
    };

    if (formData.password) payload.password = formData.password;

    let result;
    if (adminToEdit) {
      result = await dispatch(updateAdmin({ id: adminToEdit.id, data: payload }));
    } else {
      result = await dispatch(addAdmin(payload));
    }

    if (!result.error) {
      toast.success(adminToEdit ? "Admin updated successfully!" : "Admin created successfully!");
      onClose();
    } else {
      setErrors({ submit: result.payload });
    }
  };

  return (
    <div className="fixed inset-0 z-999 flex items-start justify-center p-4 sm:p-6 pt-24 overflow-y-auto">
      <div className="absolute inset-0 bg-gray-900/60 backdrop-blur-sm transition-opacity" onClick={onClose}></div>
      
      <form onSubmit={handleSubmit} className="bg-white/95 backdrop-blur-xl border border-white rounded-4xl w-full max-w-3xl relative z-10 shadow-2xl shadow-blue-900/20 overflow-hidden flex flex-col max-h-[95vh] sm:max-h-[90vh] transform transition-all">
        <div className="p-6 border-b border-gray-100/50 flex items-start justify-between bg-white/50 shrink-0">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">{adminToEdit ? "Edit Admin" : "Add New Admin"}</h2>
            <p className="text-sm text-gray-500 mt-1">{adminToEdit ? "Update admin details and permissions" : "Create admin user with specific authority"}</p>
          </div>
          <button type="button" onClick={onClose} className="text-gray-400 hover:bg-gray-100 hover:text-gray-900 p-2 rounded-xl transition-colors">
            <X size={20} />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-8 flex-1 custom-scrollbar">
          {errors.submit && <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-sm rounded-xl font-medium">{errors.submit}</div>}
          
          <section>
            <h3 className="text-sm font-bold text-gray-900 mb-4 uppercase tracking-wider">Basic Information</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div className="space-y-2">
                <label className="text-xs font-black text-gray-600 uppercase tracking-widest ml-1">Full Name *</label>
                <input 
                  type="text" 
                  value={formData.name}
                  onChange={(e) => setFormData({...formData, name: e.target.value})}
                  className={cn("w-full border rounded-2xl px-5 py-3.5 text-sm font-bold transition-all bg-gray-50/50", errors.name ? "border-rose-500 ring-4 ring-rose-500/10" : "border-gray-100 focus:border-blue-500 focus:bg-white")}
                  placeholder="Full name of admin"
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-black text-gray-600 uppercase tracking-widest ml-1">Email *</label>
                <input 
                  type="email" 
                  value={formData.email}
                  onChange={(e) => setFormData({...formData, email: e.target.value})}
                  className={cn("w-full border rounded-2xl px-5 py-3.5 text-sm font-bold transition-all bg-gray-50/50", errors.email ? "border-rose-500 ring-4 ring-rose-500/10" : "border-gray-100 focus:border-blue-500 focus:bg-white")}
                  placeholder="admin@adryter.com"
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-black text-gray-600 uppercase tracking-widest ml-1">{adminToEdit ? "New Password" : "Password *"}</label>
                <div className="relative">
                  <input 
                    type={showPassword ? "text" : "password"} 
                    value={formData.password}
                    onChange={(e) => setFormData({...formData, password: e.target.value})}
                    className={cn("w-full border rounded-2xl px-5 py-3.5 text-sm font-bold transition-all bg-gray-50/50 pr-12", errors.password ? "border-rose-500 ring-4 ring-rose-500/10" : "border-gray-100 focus:border-blue-500 focus:bg-white")}
                    placeholder={adminToEdit ? "Leave blank to keep same" : "Security code"}
                  />
                  <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute inset-y-0 right-0 flex items-center pr-4 text-gray-400">
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-xs font-black text-gray-600 uppercase tracking-widest ml-1">Confirm Password</label>
                <div className="relative">
                  <input 
                    type={showConfirmPassword ? "text" : "password"} 
                    value={formData.confirmPassword}
                    onChange={(e) => setFormData({...formData, confirmPassword: e.target.value})}
                    className={cn("w-full border rounded-2xl px-5 py-3.5 text-sm font-bold transition-all bg-gray-50/50 pr-12", errors.confirmPassword ? "border-rose-500 ring-4 ring-rose-500/10" : "border-gray-100 focus:border-blue-500 focus:bg-white")}
                    placeholder="Repeat password"
                  />
                  <button type="button" onClick={() => setShowConfirmPassword(!showConfirmPassword)} className="absolute inset-y-0 right-0 flex items-center pr-4 text-gray-400">
                    {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>
            </div>
          </section>

          <section>
            <h3 className="text-sm font-bold text-gray-900 mb-4 uppercase tracking-wider">Assign Role</h3>
            <div className="flex flex-wrap gap-4">
              {roles.map((role) => (
                <button
                  key={role}
                  type="button"
                  onClick={() => setSelectedRole(role)}
                  className={cn(
                    "flex flex-col items-center gap-2 px-6 py-5 rounded-4xl border-2 text-sm font-black transition-all flex-1 min-w-[160px] relative overflow-hidden group",
                    selectedRole === role 
                      ? "border-blue-600 bg-blue-50 text-blue-700 shadow-xl shadow-blue-500/10 scale-[1.02]" 
                      : "border-gray-100 bg-white text-gray-500 hover:border-blue-200"
                  )}
                >
                  <Shield size={24} className={selectedRole === role ? "text-blue-600 animate-pulse" : "text-gray-300"} />
                  <span className="uppercase tracking-widest text-[10px]">{role}</span>
                </button>
              ))}
            </div>
          </section>

          <section>
            <h3 className="text-sm font-bold text-gray-900 mb-4 uppercase tracking-wider">Access Permissions</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {permissionsList.map((perm) => (
                <div 
                  key={perm.id}
                  onClick={() => togglePermission(perm.id)}
                  className={cn(
                    "p-5 rounded-2xl border-2 flex items-start gap-4 transition-all bg-white relative overflow-hidden cursor-pointer",
                    selectedPermissions.includes(perm.id) 
                      ? "border-emerald-100 bg-emerald-50/30" 
                      : "border-gray-100 opacity-60"
                  )}
                >
                  <div className={cn(
                    "mt-0.5 w-6 h-6 rounded-lg flex items-center justify-center border-2 transition-all", 
                    selectedPermissions.includes(perm.id) ? "bg-emerald-500 border-emerald-500 text-white shadow-lg shadow-emerald-500/20" : "bg-gray-50 border-gray-100 text-transparent"
                  )}>
                    <CheckCircle2 size={14} />
                  </div>
                  <div>
                    <p className="text-[13px] font-black text-gray-900 leading-none mb-1">{perm.title}</p>
                    <p className="text-[11px] font-bold text-gray-500">{perm.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        <div className="p-8 border-t border-gray-100 bg-gray-50/50 flex gap-4 shrink-0">
          <button type="button" onClick={onClose} className="flex-1 px-6 py-4 bg-white border-2 border-gray-100 text-gray-700 rounded-3xl font-black uppercase text-xs tracking-widest hover:bg-gray-100 transition-all">Cancel</button>
          <button type="submit" className="flex-2 px-6 py-4 bg-blue-600 text-white rounded-3xl font-black uppercase text-xs tracking-widest shadow-xl shadow-blue-500/30 hover:bg-blue-700 transition-all active:scale-95 flex items-center justify-center gap-3">
            <Save size={18} strokeWidth={2.5} />
            {adminToEdit ? "Apply Changes" : "Confirm & Create Admin"}
          </button>
        </div>
      </form>
    </div>
  );
}
