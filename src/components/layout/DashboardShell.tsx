"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { Sidebar, getPageTitle } from "./Sidebar";
import { TopNav } from "./TopNav";
import { apiFetch } from "@/lib/api-client";
import type { SessionUser } from "@/types";
import type { Role } from "@/types";
import { roleHomePath } from "@/lib/role-routes";

const DashboardSessionContext = createContext<SessionUser | null>(null);

export function DashboardShell({
  children,
}: {
  children: React.ReactNode | ((session: SessionUser) => React.ReactNode);
}) {
  const router = useRouter();
  const pathname = usePathname();
  const inheritedSession = useContext(DashboardSessionContext);
  const [session, setSession] = useState<SessionUser | null>(null);

  useEffect(() => {
    if (inheritedSession) return;
    let active = true;
    apiFetch<{ session: SessionUser | null }>("/api/auth/me")
      .then((data) => {
        if (!active) return;
        if (!data.session) {
          router.replace("/login");
        } else {
          setSession(data.session);
        }
      })
      .catch(() => {
        if (!active) return;
        setSession(null);
        router.replace("/login");
      })

    return () => {
      active = false;
    };
  }, [inheritedSession, router]);

  useEffect(() => {
    if (!session) return;
    const requiredRole = roleForPathname(pathname);
    if (requiredRole && requiredRole !== session.role) {
      router.replace(roleHomePath(session.role));
    }
  }, [pathname, router, session]);

  if (inheritedSession) {
    return (
      <>
        {typeof children === "function"
          ? children(inheritedSession)
          : children}
      </>
    );
  }
  if (!session) return null;

  return (
    <DashboardSessionContext.Provider value={session}>
      <div className="flex min-h-screen">
        <Sidebar role={session.role} name={session.name} />
        <div className="flex-1 md:ml-64">
          <TopNav
            title={getPageTitle(session.role, pathname)}
            name={session.name}
            role={session.role}
          />
          <main className="mx-auto max-w-6xl flex-1 px-4 pb-8 pt-24 sm:px-6 md:px-10 md:py-8">
            {typeof children === "function" ? children(session) : children}
          </main>
        </div>
      </div>
    </DashboardSessionContext.Provider>
  );
}

function roleForPathname(pathname: string): Role | null {
  if (pathname.startsWith("/dashboards/group-admin")) return "ADMIN";
  if (pathname.startsWith("/dashboards/group-member")) return "MEMBER";
  if (pathname.startsWith("/dashboards/vendor-hub")) return "VENDOR";
  if (pathname.startsWith("/dashboards/vendor-customer")) return "CUSTOMER";
  return null;
}
