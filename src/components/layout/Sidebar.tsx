"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import clsx from "clsx";

import CloseIcon from "../../../assets/icons/close.svg";
import CustomersIcon from "../../../assets/icons/customer-icon.svg";
import DashboardIcon from "../../../assets/icons/dashboard-icon.svg";
import InstallmentIcon from "../../../assets/icons/installments-icon.svg";
import LogoutIcon from "../../../assets/icons/logoutIcon.svg";
import MenuIcon from "../../../assets/icons/menu-icon.svg";
import ProductsIcon from "../../../assets/icons/product-icon.svg";
import SettingsIcon from "../../../assets/icons/settings.svg";
import SupportIcon from "../../../assets/icons/support-icon.svg";
import WalletIcon from "../../../assets/icons/wallet-icon.svg";

import { roleHomePath } from "@/lib/role-routes";
import { Badge } from "@/components/ui/Badge";
import type { Role } from "@/types";
import { createClient } from "@/lib/client";
import { useNotifier } from "@/components/ui/ToastNotification";
import KreddtIcon from "../../../assets/icons/Kreddt Logo.svg";
import Image from "next/image";
import type { StaticImageData } from "next/image";

const NAV: Record<
  Role,
  { href: string; label: string; icon: StaticImageData }[]
> = {
  VENDOR: [
    {
      href: "/dashboards/vendor/dashboard",
      label: "Dashboard",
      icon: DashboardIcon,
    },
    {
      href: "/dashboards/vendor/customers",
      label: "Customers",
      icon: CustomersIcon,
    },
    {
      href: "/dashboards/vendor/products",
      label: "Products",
      icon: ProductsIcon,
    },
    {
      href: "/dashboards/vendor/installments",
      label: "Installments",
      icon: InstallmentIcon,
    },
    { href: "/dashboards/vendor/payment", label: "Payments", icon: WalletIcon },
    {
      href: "/dashboards/vendor/settings",
      label: "Settings",
      icon: SettingsIcon,
    },
    {
      href: "/dashboards/vendor/help",
      label: "Help and Support",
      icon: SupportIcon,
    },
  ],
  CUSTOMER: [
    {
      href: "/dashboards/customer/dashboard",
      label: "Dashboard",
      icon: DashboardIcon,
    },
    {
      href: "/dashboards/customer/my-purchases",
      label: "My Purchases",
      icon: ProductsIcon,
    },
    {
      href: "/dashboards/customer/installments",
      label: "My installments",
      icon: InstallmentIcon,
    },
    {
      href: "/dashboards/customer/payment",
      label: "Payment",
      icon: WalletIcon,
    },
    {
      href: "/dashboards/customer/settings",
      label: "Settings",
      icon: SettingsIcon,
    },
  ],
};

const ROLE_LABEL: Record<Role, string> = {
  VENDOR: "Vendor",
  CUSTOMER: "Customer",
};

export function getPageTitle(role: Role, pathname: string) {
  const items = NAV[role];
  const match = items.find(
    (item) => pathname === item.href || pathname.startsWith(item.href + "/"),
  );
  return match?.label ?? "Dashboard";
}

export function Sidebar({ role, name }: { role: Role; name: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const items = NAV[role];
  const { presentError } = useNotifier();

  useEffect(() => {
    if (!mobileOpen) return;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  async function handleLogout() {
    try {
      const { error } = await createClient().auth.signOut({ scope: "local" });
      if (error) throw error;
      router.replace("/login");
      router.refresh();
    } catch (error) {
      presentError(error, "Could not log you out. Please try again.");
    }
  }

  const initial = name?.trim()?.charAt(0)?.toUpperCase() || "U";

  const brand = (
    <Link href={roleHomePath(role)} className="mb-8 gap-2 px-4 py-2">
      <div className="absolute">
        <Image src={KreddtIcon} alt="" width={100} height={100} />
      </div>

      <div className="relative left-[60px] -bottom-4">
        <Badge tone={role === "VENDOR" ? "active" : "neutral"}>
          {ROLE_LABEL[role]}
        </Badge>
      </div>
    </Link>
  );

  const nav = (
    <nav className="flex-1 space-y-1 overflow-y-auto">
      {items.map((item) => {
        const active =
          pathname === item.href || pathname.startsWith(item.href + "/");
        return (
          <Link
            key={item.href}
            href={item.href}
            className={clsx(
              "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
              active
                ? "bg-primary-600 text-white"
                : "text-ink/60 hover:bg-forest-50 hover:text-ink",
            )}
          >
            <Image
              src={item.icon}
              alt=""
              width={16}
              height={16}
              className={clsx(
                "h-4 w-4",
                active ? "brightness-0 invert" : "brightness-0 opacity-50",
              )}
            />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );

  const profile = (
    <div className="mt-4 flex items-center gap-3 border-t border-line/80 pt-4">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-forest-100 text-sm font-semibold text-forest-700">
        {initial}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-ink">{name}</p>
        <p className="truncate text-xs text-ink/45">{role.toLowerCase()}</p>
      </div>
      <button
        onClick={handleLogout}
        className="shrink-0 rounded-md p-2 text-ink/40 hover:bg-clay/10 hover:text-clay"
        aria-label="Log out"
      >
        <Image
          src={LogoutIcon}
          alt=""
          width={16}
          height={16}
          className="h-4 w-4"
        />
      </button>
    </div>
  );

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-50 border-b border-line/80 bg-white/95 px-4 py-3 backdrop-blur md:hidden">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <Link href={roleHomePath(role)} className="flex items-center gap-2">
            <Image src={KreddtIcon} alt="" width={36} height={36} />
            <div className="flex flex-col items-center">
              <span className="font-display text-sm font-semibold text-ink">
                Kreddt
              </span>
              <Badge tone={role === "VENDOR" ? "active" : "neutral"}>
                {ROLE_LABEL[role]}
              </Badge>
            </div>
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="rounded-md border border-line bg-white p-2 text-ink/70"
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
            aria-controls="mobile-sidebar"
          >
            <Image
              src={mobileOpen ? CloseIcon : MenuIcon}
              alt=""
              width={20}
              height={20}
              className="h-5 w-5"
            />
          </button>
        </div>
      </header>

      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-ink/35 md:hidden"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        id="mobile-sidebar"
        className={clsx(
          "fixed inset-y-0 left-0 z-50 flex w-[85vw] max-w-xs flex-col border-r border-line/80 bg-white px-4 py-6 transition-transform duration-200 md:hidden",
          mobileOpen ? "translate-x-0" : "-translate-x-full",
        )}
      >
        {brand}
        {nav}
        {profile}
      </aside>

      <aside className="hidden h-screen w-64 flex-col border-r border-line/80 bg-white px-4 py-6 md:fixed md:inset-y-0 md:left-0 md:z-40 md:flex">
        {brand}
        {nav}
        {profile}
      </aside>
    </>
  );
}
