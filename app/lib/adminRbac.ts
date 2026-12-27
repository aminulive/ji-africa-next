export type AdminRole = "super_admin" | "admin" | "moderator" | "user";

export interface AdminAccessInfo {
  id: number;
  role: string;
  normalizedRole: AdminRole;
  tier: 0 | 1 | 2 | 3;
  label: string;
  permissions: string[];
}

export function canPerm(access: AdminAccessInfo | null, permission: string): boolean {
  if (!access) return false;
  if (access.tier === 1) return true;
  return access.permissions.includes(permission);
}

export function getRoleBadgeMeta(role: string): {
  label: string;
  shortLabel: string;
  className: string;
} {
  const clean = String(role || "").toLowerCase();
  if (clean === "super_admin") {
    return {
      label: "Tier 1 • Super Admin",
      shortLabel: "Tier 1",
      className: "bg-purple-100 text-purple-800 border-purple-200",
    };
  }
  if (clean === "admin") {
    return {
      label: "Tier 2 • Ops & Content Admin",
      shortLabel: "Tier 2",
      className: "bg-orange-100 text-brand-orange border-orange-200",
    };
  }
  if (clean === "moderator" || clean === "country_manager") {
    return {
      label: "Tier 3 • Support Moderator",
      shortLabel: "Tier 3",
      className: "bg-sky-100 text-sky-800 border-sky-200",
    };
  }
  return {
    label: "User",
    shortLabel: "User",
    className: "bg-gray-100 text-gray-600 border-gray-200",
  };
}
