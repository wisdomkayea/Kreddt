import Link from "next/link";
import {
  Bell,
  ChevronRight,
  CircleUserRound,
  KeyRound,
  ShieldCheck,
} from "lucide-react";

const sections = [
  {
    title: "Personal Information",
    description: "Manage your name, profile photo, and contact details.",
    href: "/dashboards/customer-dashboard/settings/personal-information",
    icon: CircleUserRound,
    available: true,
  },
  {
    title: "Login & Security",
    description: "Update your password and review account security.",
    href: "/dashboards/customer-dashboard/settings/login-security",
    icon: KeyRound,
    available: true,
  },
  {
    title: "Notifications",
    description: "Choose how and when you receive updates.",
    icon: Bell,
    available: false,
  },
  {
    title: "Privacy & Permissions",
    description: "Manage your privacy and data permissions.",
    icon: ShieldCheck,
    available: false,
  },
];

export default function CustomerSettingsPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header>
        <p className="text-sm font-medium text-forest-700">Account</p>
        <h1 className="mt-1 text-2xl font-semibold text-ink">Settings</h1>
        <p className="mt-2 text-sm text-ink/60">
          Manage your personal information, security, and preferences.
        </p>
      </header>

      <div className="overflow-hidden rounded-2xl border border-line bg-white">
        {sections.map((section, index) => {
          const Icon = section.icon;
          const content = (
            <div
              className={`flex items-center gap-4 px-5 py-5 sm:px-6 ${
                index > 0 ? "border-t border-line" : ""
              } ${section.available ? "transition-colors hover:bg-forest-50/50" : ""}`}
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-forest-50 text-forest-700">
                <Icon size={21} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-medium text-ink">{section.title}</span>
                <span className="mt-1 block text-sm text-ink/55">
                  {section.description}
                </span>
              </span>
              {section.available ? (
                <ChevronRight className="shrink-0 text-ink/40" size={20} />
              ) : (
                <span className="shrink-0 rounded-full bg-canvas px-3 py-1 text-xs font-medium text-ink/50">
                  Coming soon
                </span>
              )}
            </div>
          );

          return section.available ? (
            <Link key={section.title} href={section.href!} className="block">
              {content}
            </Link>
          ) : (
            <div key={section.title} aria-disabled="true">
              {content}
            </div>
          );
        })}
      </div>
    </div>
  );
}
