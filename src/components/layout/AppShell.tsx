"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { EnvironmentProvider } from "./EnvironmentContext";
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  if (pathname === "/login") {
    return <main className="min-h-screen bg-zinc-50">{children}</main>;
  }

  return (
    <EnvironmentProvider>
      <div className="flex min-h-screen bg-zinc-50 text-zinc-900">
        <Sidebar isOpen={mobileMenuOpen} onClose={() => setMobileMenuOpen(false)} />
        <div className="flex flex-1 flex-col">
          <Topbar onMenuClick={() => setMobileMenuOpen(true)} />
          <main className="flex-1 p-4 sm:p-8">{children}</main>
        </div>
      </div>
    </EnvironmentProvider>
  );
}
