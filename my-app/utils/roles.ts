/**
 * Centralized Role Detection Utility
 * Handles case-insensitive role checks for navigation and permission logic.
 */

export type UserRole = 'admin' | 'super admin' | 'manager' | 'hr' | 'developer' | 'user' | string;

export interface MinimalUser {
  role?: UserRole;
  permissions?: string[];
}

/**
 * Returns true if the user has a managerial or administrative role.
 */
export const isManagerUser = (user: MinimalUser | null | undefined): boolean => {
  if (!user || !user.role) return false;
  
  const role = user.role.toLowerCase();
  
  // High-level administrative roles
  const adminRoles = ['admin', 'super admin', 'hr', 'developer'];
  if (adminRoles.includes(role)) return true;
  
  // Specific manager role
  if (role === 'manager') return true;
  
  // Permission based fallback
  if (user.permissions && (user.permissions.includes('employees') || user.permissions.includes('reports'))) {
    return true;
  }
  
  return false;
};

/**
 * Returns the appropriate home path based on user role.
 */
export const getHomeRouteForUser = (user: MinimalUser | null | undefined): string => {
  return isManagerUser(user) ? '/(manager-tabs)' : '/(tabs)';
};
