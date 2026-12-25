import type { Role } from "@/types";

export const ROLE_HOME: Record<Role, string> = {
  VENDOR: "/dashboards/vendor/dashboard",
  CUSTOMER: "/dashboards/customer/dashboard",
};

export function roleHomePath(role: Role) {
  return ROLE_HOME[role];
}

export function installmentListPathByRole(role: Role) {
  if (role === "VENDOR") return "/dashboards/vendor/installments";
  return "/dashboards/customer/installments";
}

export function installmentDetailPathByRole(role: Role, id: string) {
  return `${installmentListPathByRole(role)}/${id}`;
}
