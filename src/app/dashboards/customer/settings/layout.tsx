import type { ReactNode } from "react";
import { DashboardShell } from "@/components/layout/DashboardShell";

export default function CustomerSettingsLayout({
  children,
}: {
  children: ReactNode;
}) {
  return <DashboardShell>{children}</DashboardShell>;
}
