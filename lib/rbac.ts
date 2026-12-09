export type Role = "SUPER_ADMIN" | "HR_ADMIN" | "HR_MANAGER" | "MANAGER" | "EMPLOYEE"

const PERMISSIONS: Record<Role, string[]> = {
  SUPER_ADMIN: ["*"],
  HR_ADMIN: [
    "employee:read", "employee:write",
    "leave:read", "leave:approve", "leave:write",
    "attendance:read", "attendance:write",
    "timesheet:read", "timesheet:approve",
    "recruitment:read", "recruitment:write",
    "performance:read", "performance:write",
    "compensation:read", "compensation:write",
    "analytics:read", "analytics:manage",
    "documents:read", "documents:write",
    "helpdesk:read", "helpdesk:manage",
    "admin:access", "admin:users",
  ],
  HR_MANAGER: [
    "employee:read", "employee:write",
    "leave:read", "leave:approve",
    "attendance:read",
    "timesheet:read", "timesheet:approve",
    "recruitment:read", "recruitment:write",
    "performance:read", "performance:write",
    "analytics:read",
    "documents:read",
    "helpdesk:read", "helpdesk:manage",
  ],
  MANAGER: [
    "employee:read",
    "leave:read", "leave:approve",
    "attendance:read",
    "timesheet:read", "timesheet:approve",
    "performance:read", "performance:write",
    "recruitment:read",
    "helpdesk:read",
    "documents:read",
  ],
  EMPLOYEE: [
    "employee:read",
    "leave:read",
    "attendance:read",
    "timesheet:read",
    "performance:read",
    "helpdesk:read",
    "documents:read",
  ],
}

export function hasPermission(role: Role | string, permission: string): boolean {
  const perms = PERMISSIONS[role as Role] ?? []
  return perms.includes("*") || perms.includes(permission)
}

export const ROLE_LABELS: Record<Role, string> = {
  SUPER_ADMIN: "Super Admin",
  HR_ADMIN: "HR Admin",
  HR_MANAGER: "HR Manager",
  MANAGER: "Manager",
  EMPLOYEE: "Employee",
}

export const ROLE_COLORS: Record<Role, string> = {
  SUPER_ADMIN: "bg-purple-100 text-purple-800",
  HR_ADMIN: "bg-blue-100 text-blue-800",
  HR_MANAGER: "bg-cyan-100 text-cyan-800",
  MANAGER: "bg-emerald-100 text-emerald-800",
  EMPLOYEE: "bg-gray-100 text-gray-700",
}
