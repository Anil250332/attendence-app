import { useState, useEffect } from "react";
import { X, Eye, EyeOff, Shield, CheckCircle2, Save, Lightbulb } from "lucide-react";
import { cn } from "../../lib/utils";
import { useDispatch } from "react-redux";
import { addAdmin, updateAdmin } from "../../redux/slices/adminSlice";

export default function AddAdminModal({ isOpen, onClose, adminToEdit }) {
  const dispatch = useDispatch();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [selectedRole, setSelectedRole] = useState("Manager");
  const [selectedPermissions, setSelectedPermissions] = useState([]);
  const [formData, setFormData] = useState({ name: "", email: "", password: "", confirmPassword: "" });
  const [errors, setErrors] = useState({});

  const roles = ["Super Admin", "Manager", "HR Admin", "Finance Admin"];
  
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
    "Manager": ["employees", "attendance", "leaves", "reports"],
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
        setSelectedRole(roles.includes(adminToEdit.role) ? adminToEdit.role : "Manager");
        setSelectedPermissions(adminToEdit.permissions || []);
      } else {
        setFormData({ name: "", email: "", password: "", confirmPassword: "" });
        setSelectedRole("Manager");
        setSelectedPermissions(rolePresets["Manager"]);
      }
    }
  }, [isOpen, adminToEdit]);

  if (!isOpen) return null;

  const togglePermission = (id) => {
    // Permission selection is now disabled as 'Custom' role is removed.
    // Roles follow strict presets.
    return;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrors({});

    // Basic validation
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
      role: selectedRole === "Custom" ? "Manager" : selectedRole,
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
      onClose();
    } else {
      setErrors({ submit: result.payload });
    }
  };

  return (
    <div className="fixed inset-0 z-[999] flex items-start justify-center p-4 sm:p-6 pt-24 overflow-y-auto">
      <div className="absolute inset-0 bg-gray-900/60 backdrop-blur-sm transition-opacity" onClick={onClose}></div>
      
      <form onSubmit={handleSubmit} className="bg-white/95 backdrop-blur-xl border border-white rounded-[2rem] w-full max-w-3xl relative z-10 shadow-2xl shadow-blue-900/20 overflow-hidden flex flex-col max-h-[95vh] sm:max-h-[90vh] transform transition-all">
        <div className="p-6 border-b border-gray-100/50 flex items-start justify-between bg-white/50 shrink-0">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">{adminToEdit ? "Edit Admin" : "Add New Admin"}</h2>
            <p className="text-sm text-gray-500 mt-1">{adminToEdit ? "Update admin details and permissions" : "Create admin user with custom permissions"}</p>
          </div>
          <button type="button" onClick={onClose} className="text-gray-400 hover:bg-gray-100 hover:text-gray-900 p-2 rounded-xl transition-colors">
            <X size={20} />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-8 flex-1 custom-scrollbar">
          {errors.submit && <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-sm rounded-xl font-medium">{errors.submit}</div>}
          
          <section>
            <h3 className="text-sm font-bold text-gray-900 mb-4">Basic Information</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Full Name *</label>
                <input 
                  type="text" 
                  value={formData.name}
                  onChange={(e) => setFormData({...formData, name: e.target.value})}
                  className={cn("w-full border rounded-xl px-4 py-3 text-sm transition-all", errors.name ? "border-rose-500" : "border-gray-200/60")}
                  placeholder="e.g., John Doe"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Email *</label>
                <input 
                  type="email" 
                  value={formData.email}
                  onChange={(e) => setFormData({...formData, email: e.target.value})}
                  className={cn("w-full border rounded-xl px-4 py-3 text-sm transition-all", errors.email ? "border-rose-500" : "border-gray-200/60")}
                  placeholder="admin@company.com"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">{adminToEdit ? "New Password" : "Password *"}</label>
                <div className="relative">
                  <input 
                    type={showPassword ? "text" : "password"} 
                    value={formData.password}
                    onChange={(e) => setFormData({...formData, password: e.target.value})}
                    className={cn("w-full border rounded-xl pl-4 pr-11 py-3 text-sm transition-all", errors.password ? "border-rose-500" : "border-gray-200/60")}
                    placeholder={adminToEdit ? "Leave blank to keep unchanged" : "Min 8 characters"}
                  />
                  <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-400">
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">{adminToEdit ? "Confirm New Password" : "Confirm Password *"}</label>
                <div className="relative">
                  <input 
                    type={showConfirmPassword ? "text" : "password"} 
                    value={formData.confirmPassword}
                    onChange={(e) => setFormData({...formData, confirmPassword: e.target.value})}
                    className={cn("w-full border rounded-xl pl-4 pr-11 py-3 text-sm transition-all", errors.confirmPassword ? "border-rose-500" : "border-gray-200/60")}
                    placeholder="Confirm password"
                  />
                  <button type="button" onClick={() => setShowConfirmPassword(!showConfirmPassword)} className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-400">
                    {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>
            </div>
          </section>

          <section>
            <h3 className="text-sm font-bold text-gray-900 mb-4">Select Role</h3>
            <div className="flex flex-wrap gap-3">
              {roles.map((role) => (
                <button
                  key={role}
                  type="button"
                  onClick={() => setSelectedRole(role)}
                  className={cn(
                    "flex items-center gap-2 px-4 py-3 rounded-xl border text-sm font-bold transition-all flex-1 min-w-[140px] justify-center",
                    selectedRole === role ? "border-blue-500 bg-blue-50 text-blue-700" : "border-gray-200 text-gray-700"
                  )}
                >
                  <Shield size={16} className={selectedRole === role ? "text-blue-500" : "text-gray-400"} />
                  {role}
                </button>
              ))}
            </div>
          </section>

          <section>
            <h3 className="text-sm font-bold text-gray-900 mb-4">Permissions</h3>
            {errors.permissions && <p className="text-xs text-rose-500 mb-2">{errors.permissions}</p>}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {permissionsList.map((perm) => (
                <div 
                  key={perm.id}
                  onClick={() => togglePermission(perm.id)}
                  className={cn(
                    "p-4 rounded-xl border flex items-start gap-3 transition-all",
                    selectedRole !== "Custom" ? "opacity-70 cursor-default" : "cursor-pointer",
                    selectedPermissions.includes(perm.id) ? "border-blue-200 bg-blue-50/50" : "border-gray-200"
                  )}
                >
                  <div className={cn("mt-0.5 w-5 h-5 rounded flex items-center justify-center border", selectedPermissions.includes(perm.id) ? "bg-blue-600 border-blue-600" : "bg-white border-gray-300")}>
                    {selectedPermissions.includes(perm.id) && <CheckCircle2 size={14} className="text-white" />}
                  </div>
                  <div>
                    <p className="text-sm font-bold text-gray-900">{perm.title}</p>
                    <p className="text-xs text-gray-500">{perm.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        <div className="p-6 border-t border-gray-100/50 bg-white/50 flex gap-3 shrink-0">
          <button type="button" onClick={onClose} className="flex-1 px-4 py-3 border border-gray-200 rounded-xl font-bold">Cancel</button>
          <button type="submit" className="flex-1 px-4 py-3 bg-blue-600 text-white rounded-xl font-bold shadow-md shadow-blue-500/20 transition-all flex items-center justify-center gap-2">
            <Save size={18} />
            {adminToEdit ? "Save Changes" : "Create Admin"}
          </button>
        </div>
      </form>
    </div>
  );
}
