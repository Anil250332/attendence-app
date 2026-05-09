import { Navigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { useToast } from "./ToastContext";
import { useEffect } from "react";

/**
 * ProtectedRoute: Enforces Role-Based Access Control (RBAC)
 * @param {string} permission - The specific permission required for this route
 * @param {boolean} superOnly - If true, only Super Admin can access
 */
export const ProtectedRoute = ({ children, permission, superOnly = false }) => {
  const { admin, token } = useSelector((state) => state.auth);
  const toast = useToast();

  useEffect(() => {
    if (token && admin) {
      // Hard block for 'Manager' role - Managers are NOT allowed in the Admin Panel
      if (admin.role === 'Manager') {
        toast.error("Unauthorized: Managers are restricted from the Admin Panel. Please use the Mobile App.");
        // We will let the rendering logic below handle the redirect
        return;
      }

      const isSuperAdmin = admin.role === 'Super Admin';
      const hasPermission = isSuperAdmin || admin.permissions?.includes(permission);

      if (superOnly && !isSuperAdmin) {
        toast.error("Restricted Access: Super Admin authority required.");
      } else if (permission && !hasPermission) {
        toast.error(`Access Denied: You do not have permission for '${permission}' module.`);
      }
    }
  }, [admin, token, permission, superOnly, toast]);

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  // Hard Block for Managers
  if (admin?.role === 'Manager') {
    return <Navigate to="/login" replace />;
  }

  const isSuperAdmin = admin?.role === 'Super Admin';
  const hasPermission = isSuperAdmin || admin?.permissions?.includes(permission);

  // Hard Block
  if (superOnly && !isSuperAdmin) {
    return <Navigate to="/" replace />;
  }

  if (permission && !hasPermission) {
    return <Navigate to="/" replace />;
  }

  return children;
};
