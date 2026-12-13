"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { EnvironmentProvider } from "./EnvironmentContext";
import MobileNav from "./MobileNav";
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [authorized, setAuthorized] = useState(false);

  useEffect(() => {
    if (pathname === "/login" || pathname === "/privacy") {
      setAuthorized(true);
      return;
    }

    let active = true;
    const supabase = createClient();

    supabase.auth.getUser().then(({ data }) => {
      if (!active) return;
      if (!data.user) {
        setAuthorized(false);
        router.replace("/login");
      } else {
        setAuthorized(true);
      }
    });

    return () => {
      active = false;
    };
  }, [pathname, router]);

  if (pathname === "/login" || pathname === "/privacy") {
    return <main className="min-h-screen bg-zinc-50">{children}</main>;
  }

  if (!authorized) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-zinc-50 text-sm text-zinc-500">
        Checking session...
      </main>
    );
  }

  return (
    <EnvironmentProvider>
      <div className="flex min-h-screen bg-zinc-50 text-zinc-900">
        <Sidebar isOpen={mobileMenuOpen} onClose={() => setMobileMenuOpen(false)} />
        <div className="flex flex-1 flex-col">
          <Topbar onMenuClick={() => setMobileMenuOpen(true)} />
          <main className="flex-1 p-4 pb-24 sm:p-8 md:pb-8">{children}</main>
        </div>
        <MobileNav />
      </div>
    </EnvironmentProvider>
  );
}
