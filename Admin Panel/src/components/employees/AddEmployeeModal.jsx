import { X, Eye, EyeOff, Save, Shield, Info, Plus } from "lucide-react";
import { useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { addEmployee, updateEmployee, fetchAllManagers } from "../../redux/slices/employeeSlice";
import { cn } from "../../lib/utils";

export default function AddEmployeeModal({ isOpen, onClose, employeeToEdit }) {
  const dispatch = useDispatch();
  const { loading } = useSelector((state) => state.employees);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    emp_id: "",
    department: "",
    role: "Employee",
    email: "",
    phone: "",
    joining_date: "",
    dob: "",
    password: "",
    confirmPassword: "",
    manager_id: "",
    base_salary: "",
    isPaidLeaveEligible: false
  });

  const [isManager, setIsManager] = useState(false);
  const [selectedSubordinates, setSelectedSubordinates] = useState([]);

  const { list: employees, managers: allManagers } = useSelector((state) => state.employees);

  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (!isOpen) return;
    
    dispatch(fetchAllManagers());
    setErrors({});
    if (employeeToEdit) {
      // Find subordinates for this employee
      const subs = (employees || [])
        .filter(emp => emp.managerId === employeeToEdit.id)
        .map(emp => emp.id);

      setIsManager(employeeToEdit.role === 'Manager' || subs.length > 0);
      setSelectedSubordinates(subs);

      setFormData({
        name: employeeToEdit.name || "",
        emp_id: employeeToEdit.empId || employeeToEdit.emp_id || `EMP-${employeeToEdit.id}`,
        department: employeeToEdit.department || "",
        role: employeeToEdit.role || "",
        email: employeeToEdit.email || "",
        phone: employeeToEdit.phone || "",
        joining_date: employeeToEdit.joiningDate
          ? new Date(employeeToEdit.joiningDate).toISOString().split('T')[0]
          : (employeeToEdit.joining_date ? new Date(employeeToEdit.joining_date).toISOString().split('T')[0] : ""),
        dob: employeeToEdit.dob ? new Date(employeeToEdit.dob).toISOString().split('T')[0] : "",
        password: "",
        confirmPassword: "",
        manager_id: employeeToEdit.managerId || employeeToEdit.manager_id || "",
        base_salary: employeeToEdit.baseSalary || employeeToEdit.base_salary || "",
        isPaidLeaveEligible: employeeToEdit.isPaidLeaveEligible !== undefined ? !!employeeToEdit.isPaidLeaveEligible : false
      });
    } else {
      setIsManager(false);
      setSelectedSubordinates([]);

      // Calculate Next ID based on current list
      const lastId = (employees || []).length > 0 ? Math.max(...employees.map(e => e.id)) : 0;
      const nextId = lastId + 1;

      setFormData({
        name: "",
        emp_id: `EMP-${nextId}`,
        department: "",
        role: "Employee",
        email: "",
        phone: "",
        joining_date: new Date().toISOString().split('T')[0],
        dob: "",
        password: "",
        confirmPassword: "",
        manager_id: "",
        base_salary: "",
        isPaidLeaveEligible: false
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [employeeToEdit, isOpen, dispatch]);

  const validateForm = () => {
    const newErrors = {};
    if (!formData.name?.trim()) newErrors.name = "Full Name is required";
    if (!formData.emp_id?.trim()) newErrors.emp_id = "Employee ID is required";
    if (!formData.department) newErrors.department = "Department is required";
    if (!formData.role?.trim()) newErrors.role = "Role is required";

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!formData.email) {
      newErrors.email = "Email address is required";
    } else if (!emailRegex.test(formData.email)) {
      newErrors.email = "Please enter a valid email address";
    }

    // Phone validation (10 digits)
    if (!formData.phone) {
      newErrors.phone = "Phone number is required";
    } else if (!/^\d{10}$/.test(formData.phone)) {
      newErrors.phone = "Phone number must be 10 digits";
    }

    if (!formData.joining_date) newErrors.joining_date = "Joining date is required";

    if (!formData.base_salary) {
      newErrors.base_salary = "Base salary is required";
    } else if (isNaN(formData.base_salary) || Number(formData.base_salary) <= 0) {
      newErrors.base_salary = "Enter a valid salary amount";
    }

    // Password validation for new employees
    if (!employeeToEdit) {
      if (!formData.password) {
        newErrors.password = "Password is required";
      } else if (formData.password.length < 8) {
        newErrors.password = "Password must be at least 8 characters";
      }

      if (formData.password !== formData.confirmPassword) {
        newErrors.confirmPassword = "Passwords do not match";
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    if (name === "phone") {
      const cleaned = value.replace(/\D/g, "").substring(0, 10);
      setFormData(prev => ({ ...prev, [name]: cleaned }));
      return;
    }

    if (name === "base_salary") {
      // Prevent negative values and the minus sign
      if (value.includes('-') || (value !== "" && parseFloat(value) < 0)) return;
    }

    setFormData(prev => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: "" }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) return;

    // Logic for role based on isManager toggle
    let finalRole = formData.role;
    if (isManager) {
      // If privileged, the role MUST be Manager for the system to recognize them
      finalRole = "Manager";
    } else {
      if (finalRole === "Manager") finalRole = "Employee";
    }

    // Clean payload for backend requirements
    const payload = {
      name: formData.name.trim(),
      emp_id: formData.emp_id.trim(),
      email: formData.email.trim(),
      department: formData.department,
      role: finalRole,
      joining_date: formData.joining_date,
      phone: formData.phone || null,
      dob: formData.dob || null,
      base_salary: formData.base_salary ? parseFloat(formData.base_salary) : 0,
      manager_id: formData.manager_id ? parseInt(formData.manager_id) : null,
      isPaidLeaveEligible: formData.isPaidLeaveEligible,
      subordinateIds: isManager ? selectedSubordinates.map(id => parseInt(id)) : []
    };

    // Only include password for new employees
    if (!employeeToEdit) {
      payload.password = formData.password;
    }

    setIsSubmitting(true);
    setErrors({}); // Clear previous errors

    try {
      if (employeeToEdit) {
        await dispatch(updateEmployee({ id: employeeToEdit.id, data: payload })).unwrap();
      } else {
        await dispatch(addEmployee(payload)).unwrap();
      }
      dispatch(fetchAllManagers());
      onClose();
    } catch (err) {
      console.error("Submission error:", err);
      const errorMsg = typeof err === 'string' ? err : (err?.message || "Failed to save employee profile.");
      setErrors(prev => ({ 
        ...prev, 
        global: errorMsg 
      }));
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-999 flex items-start justify-center p-4 sm:p-6 pt-24 overflow-y-auto">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-gray-900/60 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      ></div>

      {/* Modal */}
      <div className="bg-white/95 backdrop-blur-xl border border-white rounded-4xl w-full max-w-2xl relative z-10 shadow-2xl shadow-violet-900/20 overflow-hidden flex flex-col max-h-[95vh] sm:max-h-[90vh] transform transition-all">
        {/* Header */}
        <div className="p-6 border-b border-gray-100/50 flex items-start justify-between bg-white/50">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">{employeeToEdit ? "Edit Employee Profile" : "Create New Employee"}</h2>
            <p className="text-sm text-gray-500 mt-1">Fill in the details to {employeeToEdit ? "update" : "register"} an employee</p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:bg-gray-100 hover:text-gray-900 p-2 rounded-xl transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto">
          {/* Global Error Banner */}
          {errors.global && (
            <div className="mb-6 p-4 bg-rose-50 border border-rose-100 rounded-2xl flex items-center gap-3 animate-in fade-in slide-in-from-top-2 duration-300">
              <div className="w-10 h-10 rounded-xl bg-rose-100 flex items-center justify-center text-rose-600 shrink-0">
                <X size={20} />
              </div>
              <div>
                <h4 className="text-sm font-bold text-rose-900">Registration Failed</h4>
                <p className="text-xs text-rose-600 font-medium">{errors.global}</p>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} id="employee-form" className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {/* Full Name */}
              <div className="sm:col-span-1">
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2 ml-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  placeholder="e.g., John Doe"
                  className={cn(
                    "w-full border rounded-xl px-4 py-3 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-violet-500 bg-white shadow-sm placeholder:text-gray-400 transition-all",
                    errors.name ? "border-rose-500 ring-1 ring-rose-500" : "border-gray-200 hover:border-violet-300"
                  )}
                />
                {errors.name && <p className="text-[11px] text-rose-500 mt-1.5 font-bold ml-1 flex items-center gap-1"><span className="w-1 h-1 rounded-full bg-rose-500"></span> {errors.name}</p>}
              </div>

              {/* Employee ID */}
              <div className="sm:col-span-1">
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2 ml-1">
                  Employee ID * (System Generated)
                </label>
                <input
                  type="text"
                  name="emp_id"
                  value={formData.emp_id}
                  readOnly
                  className="w-full border border-gray-200 bg-gray-50 rounded-xl px-4 py-3 text-sm text-gray-500 cursor-not-allowed font-mono font-bold"
                />
              </div>

              {/* Email */}
              <div className="sm:col-span-1">
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2 ml-1">
                  Email Address *
                </label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="employee@company.com"
                  className={cn(
                    "w-full border rounded-xl px-4 py-3 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-violet-500 bg-white shadow-sm placeholder:text-gray-400 transition-all",
                    errors.email ? "border-rose-500 ring-1 ring-rose-500" : "border-gray-200 hover:border-violet-300"
                  )}
                />
                {errors.email && <p className="text-[11px] text-rose-500 mt-1.5 font-bold ml-1 flex items-center gap-1"><span className="w-1 h-1 rounded-full bg-rose-500"></span> {errors.email}</p>}
              </div>

              {/* Phone */}
              <div className="sm:col-span-1">
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2 ml-1">
                  Phone Number *
                </label>
                <input
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  placeholder="10-digit mobile number"
                  className={cn(
                    "w-full border rounded-xl px-4 py-3 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-violet-500 bg-white shadow-sm placeholder:text-gray-400 transition-all",
                    errors.phone ? "border-rose-500 ring-1 ring-rose-500" : "border-gray-200 hover:border-violet-300"
                  )}
                />
                {errors.phone && <p className="text-[11px] text-rose-500 mt-1.5 font-bold ml-1 flex items-center gap-1"><span className="w-1 h-1 rounded-full bg-rose-500"></span> {errors.phone}</p>}
              </div>

              {/* Department */}
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2 ml-1">
                  Department *
                </label>
                <select
                  name="department"
                  value={formData.department}
                  onChange={handleChange}
                  className={cn(
                    "w-full border rounded-xl px-4 py-3 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-violet-500 bg-white shadow-sm appearance-none cursor-pointer transition-all",
                    errors.department ? "border-rose-500 ring-1 ring-rose-500" : "border-gray-200 hover:border-violet-300"
                  )}
                >
                  <option value="">Select Department</option>
                  <option value="Creative teem">Creative teem</option>

                  <option value="Engineering">Engineering</option>
                  <option value="Marketing">Marketing</option>
                  <option value="Sales">Sales</option>
                  <option value="HR">HR</option>

                  <option value="Operations">Operations</option>
                  <option value="Finance">Finance</option>
                </select>
                {errors.department && <p className="text-[11px] text-rose-500 mt-1.5 font-bold ml-1 flex items-center gap-1"><span className="w-1 h-1 rounded-full bg-rose-500"></span> {errors.department}</p>}
              </div>

              {/* Role */}
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2 ml-1">
                  Designation / Role *
                </label>
                <input
                  type="text"
                  name="role"
                  value={formData.role}
                  onChange={handleChange}
                  placeholder="e.g., Senior Developer"
                  className={cn(
                    "w-full border rounded-xl px-4 py-3 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-violet-500 bg-white shadow-sm placeholder:text-gray-400 transition-all",
                    errors.role ? "border-rose-500 ring-1 ring-rose-500" : "border-gray-200 hover:border-violet-300"
                  )}
                />
                {errors.role && <p className="text-[11px] text-rose-500 mt-1.5 font-bold ml-1 flex items-center gap-1"><span className="w-1 h-1 rounded-full bg-rose-500"></span> {errors.role}</p>}
              </div>

              {/* Base Salary */}
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2 ml-1">
                  Monthly Base Salary *
                </label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 font-bold">₹</span>
                  <input
                    type="number"
                    name="base_salary"
                    min="0"
                    value={formData.base_salary}
                    onChange={handleChange}
                    placeholder="e.g., 25000"
                    className={cn(
                      "w-full border rounded-xl pl-8 pr-4 py-3 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-violet-500 bg-white shadow-sm placeholder:text-gray-400 transition-all",
                      errors.base_salary ? "border-rose-500 ring-1 ring-rose-500" : "border-gray-200 hover:border-violet-300"
                    )}
                  />
                </div>
                {errors.base_salary && <p className="text-[11px] text-rose-500 mt-1.5 font-bold ml-1 flex items-center gap-1"><span className="w-1 h-1 rounded-full bg-rose-500"></span> {errors.base_salary}</p>}
              </div>

              {/* Joining Date */}
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2 ml-1">
                  Joining Date *
                </label>
                <input
                  type="date"
                  name="joining_date"
                  value={formData.joining_date}
                  onChange={handleChange}
                  className={cn(
                    "w-full border rounded-xl px-4 py-3 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-violet-500 bg-white shadow-sm transition-all",
                    errors.joining_date ? "border-rose-500 ring-1 ring-rose-500" : "border-gray-200 hover:border-violet-300"
                  )}
                />
                {errors.joining_date && <p className="text-[11px] text-rose-500 mt-1.5 font-bold ml-1 flex items-center gap-1"><span className="w-1 h-1 rounded-full bg-rose-500"></span> {errors.joining_date}</p>}
              </div>

              {/* Date of Birth */}
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2 ml-1">
                  Date of Birth (DOB)
                </label>
                <input
                  type="date"
                  name="dob"
                  value={formData.dob}
                  onChange={handleChange}
                  className="w-full border border-gray-200 hover:border-violet-300 rounded-xl px-4 py-3 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-violet-500 bg-white shadow-sm transition-all"
                />
              </div>

              {/* Assign Manager - FILTERED: Only show Managers (NOT Super Admin) */}
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2 ml-1">
                  Assign Reporting Manager
                </label>
                <select
                  name="manager_id"
                  value={formData.manager_id}
                  onChange={handleChange}
                  disabled={isManager}
                  className={cn(
                    "w-full border rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500 bg-white shadow-sm appearance-none cursor-pointer transition-all",
                    isManager 
                      ? "bg-gray-100 text-gray-400 cursor-not-allowed border-gray-200" 
                      : "border-gray-200 hover:border-violet-300 text-gray-900"
                  )}
                >
                  <option value="">Select Manager (Optional)</option>
                  {(allManagers || [])
                    .filter(e => e.id !== employeeToEdit?.id)
                    .map(emp => (
                      <option key={emp.id} value={emp.id}>
                        {emp.name} ({emp.empId || emp.emp_id})
                      </option>
                    ))
                  }
                </select>
                {isManager ? (
                  <p className="text-[10px] text-amber-600 font-bold mt-1.5 ml-1 flex items-center gap-1">
                    <Info size={12} /> A manager cannot have a reporting manager.
                  </p>
                ) : (
                  <p className="text-[10px] text-gray-400 mt-1.5 ml-1 italic">Only users with the 'Manager' role can be assigned as reporting heads.</p>
                )}
              </div>

              {/* Make Manager Logic */}
              <div className="sm:col-span-2 pt-6 border-t border-gray-100/80 mt-2 space-y-4">
                {/* Paid Leave Toggle */}
                <div className="flex items-center justify-between p-4 bg-emerald-50/50 rounded-2xl border border-emerald-100 transition-all hover:bg-emerald-50">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-emerald-600 flex items-center justify-center text-white shadow-lg shadow-emerald-200">
                      <Plus size={20} />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-gray-900">Paid Leave Benefit</h3>
                      <p className="text-xs text-gray-500">Employee gets 1 paid leave every month</p>
                    </div>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      name="isPaidLeaveEligible"
                      checked={formData.isPaidLeaveEligible}
                      onChange={handleChange}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-emerald-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
                  </label>
                </div>

                {/* Manager Toggle */}
                <div className={cn(
                  "flex items-center justify-between p-4 rounded-2xl border transition-all",
                  formData.manager_id 
                    ? "bg-gray-50/50 border-gray-200 opacity-60" 
                    : "bg-violet-50/50 border-violet-100 hover:bg-violet-50"
                )}>
                  <div className="flex items-center gap-3">
                    <div className={cn(
                      "w-10 h-10 rounded-xl flex items-center justify-center text-white shadow-lg",
                      formData.manager_id ? "bg-gray-400 shadow-gray-200" : "bg-violet-600 shadow-violet-200"
                    )}>
                      <Shield size={20} />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-gray-900">Privileged Account</h3>
                      <p className="text-xs text-gray-500">
                        {formData.manager_id 
                          ? "Cannot manage a team while reporting to another manager" 
                          : "Enable this if the employee will manage a team"
                        }
                      </p>
                    </div>
                  </div>
                  <label className={cn("relative inline-flex items-center", formData.manager_id ? "cursor-not-allowed" : "cursor-pointer")}>
                    <input
                      type="checkbox"
                      checked={isManager}
                      disabled={!!formData.manager_id}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        if (!checked && selectedSubordinates.length > 0) {
                          const confirmDemote = window.confirm(
                            "Warning: Disabling Privileged Account will unassign all subordinates reporting to this manager. Proceed?"
                          );
                          if (!confirmDemote) return;
                        }
                        setIsManager(checked);
                        if (checked) {
                          setFormData(prev => ({ ...prev, manager_id: "" }));
                        } else {
                          setSelectedSubordinates([]);
                        }
                      }}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-violet-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-violet-600"></div>
                  </label>
                </div>

                {isManager && (
                  <div className="mt-4 p-5 rounded-2xl bg-white border-2 border-violet-100 animate-in fade-in slide-in-from-top-4 duration-300 shadow-sm">
                    <label className="text-[10px] font-black text-violet-700 uppercase tracking-widest mb-4 flex items-center gap-2">
                      <div className="w-4 h-[2px] bg-violet-700"></div>
                      Assign Subordinates (Teams reporting to them)
                    </label>

                    <div className="space-y-4">
                      {/* Selected Tags */}
                      <div className="flex flex-wrap gap-2">
                        {selectedSubordinates.length === 0 ? (
                          <div className="w-full py-4 border-2 border-dashed border-gray-100 rounded-xl flex flex-col items-center justify-center">
                            <p className="text-xs text-gray-400">No subordinates selected yet.</p>
                          </div>
                        ) : (
                          selectedSubordinates.map(subId => {
                            const emp = employees.find(e => e.id === subId);
                            return (
                              <div key={subId} className="flex items-center gap-2 px-3 py-2 bg-violet-600 rounded-xl text-[11px] font-bold text-white shadow-sm animate-in zoom-in-95 group">
                                <span>{emp?.name} ({emp?.empId || emp?.emp_id})</span>
                                <button
                                  type="button"
                                  onClick={() => setSelectedSubordinates(prev => prev.filter(id => id !== subId))}
                                  className="text-white/60 hover:text-white transition-colors"
                                >
                                  <X size={14} />
                                </button>
                              </div>
                            );
                          })
                        )}
                      </div>

                      {/* Employee Selector - FILTERED: Only show regular Employees WITHOUT a manager */}
                      <div className="relative">
                        <p className="text-[11px] font-bold text-gray-500 mb-2 ml-1">Select employees without an assigned manager:</p>
                        <select
                          multiple
                          className="w-full border border-gray-200 rounded-xl px-2 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-violet-500 bg-gray-50/30 shadow-inner min-h-[160px] scrollbar-thin scrollbar-thumb-violet-200"
                          onChange={(e) => {
                            const value = parseInt(e.target.value);
                            if (!selectedSubordinates.includes(value)) {
                              setSelectedSubordinates([...selectedSubordinates, value]);
                            }
                          }}
                        >
                          {employees
                            .filter(e =>
                              e.role === 'Employee' && // Only regular employees
                              e.id !== employeeToEdit?.id && // Not the current person being edited
                              (!e.managerId || e.managerId === employeeToEdit?.id) && // No manager OR already reports to this person
                              !selectedSubordinates.includes(e.id)
                            )
                            .map(emp => (
                              <option key={emp.id} value={emp.id} className="py-3 px-3 cursor-pointer hover:bg-violet-600 hover:text-white rounded-lg mb-1 font-medium border-b border-gray-50 last:border-0">
                                {emp.name} ({emp.empId || emp.emp_id})
                              </option>
                            ))
                          }
                        </select>
                        <div className="mt-3 flex items-center gap-2 bg-amber-50 p-2 rounded-lg border border-amber-100">
                          <Info size={14} color="#D97706" />
                          <p className="text-[10px] text-amber-700 font-bold">
                            Showing employees who don't have a manager yet.
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {!employeeToEdit && (
                <>
                  {/* Password */}
                  <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2 ml-1">
                      Set Login Password *
                    </label>
                    <div className="relative">
                      <input
                        type={showPassword ? "text" : "password"}
                        name="password"
                        value={formData.password}
                        onChange={handleChange}
                        placeholder="Min 8 characters"
                        className={cn(
                          "w-full border rounded-xl pl-4 pr-11 py-3 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-violet-500 bg-white shadow-sm placeholder:text-gray-400 transition-all",
                          errors.password ? "border-rose-500 ring-1 ring-rose-500" : "border-gray-200 hover:border-violet-300"
                        )}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-400 hover:text-violet-600 transition-colors"
                      >
                        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                    {errors.password && <p className="text-[11px] text-rose-500 mt-1.5 font-bold ml-1 flex items-center gap-1"><span className="w-1 h-1 rounded-full bg-rose-500"></span> {errors.password}</p>}
                  </div>

                  {/* Confirm Password */}
                  <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2 ml-1">
                      Confirm Password *
                    </label>
                    <div className="relative">
                      <input
                        type={showConfirmPassword ? "text" : "password"}
                        name="confirmPassword"
                        value={formData.confirmPassword}
                        onChange={handleChange}
                        placeholder="Re-type password"
                        className={cn(
                          "w-full border rounded-xl pl-4 pr-11 py-3 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-violet-500 bg-white shadow-sm placeholder:text-gray-400 transition-all",
                          errors.confirmPassword ? "border-rose-500 ring-1 ring-rose-500" : "border-gray-200 hover:border-violet-300"
                        )}
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-400 hover:text-violet-600 transition-colors"
                      >
                        {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                    {errors.confirmPassword && <p className="text-[11px] text-rose-500 mt-1.5 font-bold ml-1 flex items-center gap-1"><span className="w-1 h-1 rounded-full bg-rose-500"></span> {errors.confirmPassword}</p>}
                  </div>
                </>
              )}
            </div>
          </form>
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-gray-100/50 bg-gray-50/50 flex gap-4">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 px-6 py-4 border border-gray-200 bg-white text-gray-700 rounded-2xl font-bold hover:bg-gray-50 transition-all shadow-sm active:scale-[0.98]"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="employee-form"
            disabled={isSubmitting || loading}
            className="flex-2 px-6 py-4 bg-linear-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 text-white rounded-2xl font-black shadow-lg shadow-violet-500/25 transition-all flex items-center justify-center gap-2 disabled:opacity-70 active:scale-[0.98]"
          >
            {isSubmitting || loading ? (
              <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
            ) : (
              <>
                <Save size={20} strokeWidth={3} />
                {employeeToEdit ? "UPDATE PROFILE" : "REGISTER EMPLOYEE"}
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
