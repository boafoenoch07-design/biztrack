"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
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

  const showQuickAdd = !pathname.startsWith("/transactions");

  return (
    <EnvironmentProvider>
      <div className="flex min-h-screen bg-zinc-50 text-zinc-900">
        <Sidebar isOpen={mobileMenuOpen} onClose={() => setMobileMenuOpen(false)} />
        <div className="flex flex-1 flex-col">
          <Topbar onMenuClick={() => setMobileMenuOpen(true)} />
          <main className="flex-1 p-4 pb-28 sm:p-8 md:pb-8">{children}</main>
        </div>
        {showQuickAdd && (
          <Link
            href="/transactions?add=1"
            aria-label="Quick add transaction"
            className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] right-4 z-30 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-600 text-white shadow-lg shadow-emerald-600/30 transition hover:bg-emerald-700 active:scale-95 md:hidden"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" className="h-6 w-6">
              <path d="M12 5v14M5 12h14" />
            </svg>
          </Link>
        )}
        <MobileNav />
      </div>
    </EnvironmentProvider>
  );
}

