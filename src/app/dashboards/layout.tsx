import { DashboardShell } from "@/components/layout/DashboardShell";

export default function DashboardsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <DashboardShell>{children}</DashboardShell>;
}
