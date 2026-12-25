import type { Role } from "@/types";

export const ROLE_HOME: Record<Role, string> = {
  VENDOR: "/dashboards/vendor-dashboard/dashboard",
  CUSTOMER: "/dashboards/customer-dashboard/dashboard",
};

export function roleHomePath(role: Role) {
  return ROLE_HOME[role];
}

export function installmentListPathByRole(role: Role) {
  if (role === "VENDOR") return "/dashboards/vendor-dashboard/installments";
  return "/dashboards/customer-dashboard/installments";
}

export function installmentDetailPathByRole(role: Role, id: string) {
  return `${installmentListPathByRole(role)}/${id}`;
}
