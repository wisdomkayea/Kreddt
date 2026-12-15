"use client";

import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { Sidebar, getPageTitle } from "./Sidebar";
import { TopNav } from "./TopNav";
import { apiFetch } from "@/lib/api-client";
import type { SessionUser } from "@/types";
import type { Role } from "@/types";
import { roleHomePath } from "@/lib/role-routes";

export function DashboardShell({
  children,
}: {
  children: React.ReactNode | ((session: SessionUser) => React.ReactNode);
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [session, setSession] = useState<SessionUser | null>(null);
  const [isCheckingSession, setIsCheckingSession] = useState(true);

  useEffect(() => {
    let active = true;
    setIsCheckingSession(true);
    apiFetch<{ session: SessionUser | null }>("/api/auth/me")
      .then((data) => {
        if (!active) return;
        if (!data.session) {
          router.replace("/login");
        } else if (
          roleForPathname(pathname) &&
          roleForPathname(pathname) !== data.session.role
        ) {
          router.replace(roleHomePath(data.session.role));
        } else {
          setSession(data.session);
        }
      })
      .catch(() => {
        if (!active) return;
        setSession(null);
        router.replace("/login");
      })
      .finally(() => {
        if (active) setIsCheckingSession(false);
      });

    return () => {
      active = false;
    };
  }, [pathname, router]);

  if (!session) return null;

  return (
    <div className="flex min-h-screen">
      <Sidebar role={session.role} name={session.name} />
      <div className="flex-1 md:ml-64">
        <TopNav
          title={getPageTitle(session.role, pathname)}
          name={session.name}
        />
        <main className="mx-auto max-w-6xl flex-1 px-4 pb-8 pt-24 sm:px-6 md:px-10 md:py-8">
          {typeof children === "function" ? children(session) : children}
        </main>
      </div>
    </div>
  );
}

function roleForPathname(pathname: string): Role | null {
  if (pathname.startsWith("/dashboards/group-admin")) return "ADMIN";
  if (pathname.startsWith("/dashboards/group-member")) return "MEMBER";
  if (pathname.startsWith("/dashboards/vendor-hub")) return "VENDOR";
  if (pathname.startsWith("/dashboards/vendor-customer")) return "CUSTOMER";
  return null;
}
