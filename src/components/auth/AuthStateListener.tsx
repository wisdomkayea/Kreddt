"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/lib/client";
import { clearVendorVerificationReminderDismissals } from "@/lib/vendor-verification";

export function AuthStateListener() {
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    const supabase = createClient();
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT") {
        clearVendorVerificationReminderDismissals();
        if (pathname.startsWith("/dashboards/")) {
          router.replace("/login");
        }
      } else if (event === "SIGNED_IN" && session) {
        clearVendorVerificationReminderDismissals();
        router.refresh();
      }
    });

    return () => subscription.unsubscribe();
  }, [pathname, router]);

  return null;
}
