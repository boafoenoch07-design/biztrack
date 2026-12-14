"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

const tabs = [
  { name: "Dashboard", href: "/dashboard" },
  { name: "Transactions", href: "/transactions" },
  { name: "Budgets", href: "/budgets" },
  { name: "Savings", href: "/savings" },
  { name: "Debts", href: "/debts" },
];

export default function MobileNav() {
  const pathname = usePathname();
  const router = useRouter();
  const [moreOpen, setMoreOpen] = useState(false);

  async function handleLogout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    setMoreOpen(false);
    router.push("/login");
    router.refresh();
  }

  const isMoreActive = pathname === "/reports" || pathname === "/settings";

  return (
    <>
      {moreOpen && (
        <div
          className="fixed inset-0 z-30 md:hidden"
          onClick={() => setMoreOpen(false)}
        >
          <div
            className="fixed bottom-16 right-3 z-40 w-48 rounded-xl border border-zinc-200 bg-white p-2 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <Link
              href="/reports"
              onClick={() => setMoreOpen(false)}
              className={
                "block rounded-lg px-3 py-2 text-sm font-medium " +
                (pathname === "/reports"
                  ? "bg-zinc-900 text-white"
                  : "text-zinc-700 hover:bg-zinc-100")
              }
            >
              Reports
            </Link>
            <Link
              href="/privacy"
              onClick={() => setMoreOpen(false)}
              className="mt-1 block rounded-lg px-3 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-100"
            >
              Privacy Policy
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="mt-1 block w-full rounded-lg px-3 py-2 text-left text-sm font-medium text-rose-600 hover:bg-rose-50"
            >
              Log out
            </button>
          </div>
        </div>
      )}

      <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-6 gap-1 border-t border-zinc-200 bg-white/95 px-1.5 py-2 backdrop-blur md:hidden">
        {tabs.map((tab) => {
          const active = pathname === tab.href;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              onClick={() => setMoreOpen(false)}
              className={
                "flex items-center justify-center rounded-lg px-1 py-2 text-center text-[10px] tracking-tight transition " +
                (active
                  ? "bg-zinc-900 font-semibold text-white"
                  : "font-medium text-zinc-600 hover:text-zinc-900")
              }
            >
              <span className="truncate">{tab.name}</span>
            </Link>
          );
        })}

        <button
          type="button"
          onClick={() => setMoreOpen(!moreOpen)}
          className={
            "flex items-center justify-center rounded-lg px-1 py-2 text-center text-[10px] tracking-tight transition " +
            (isMoreActive || moreOpen
              ? "bg-zinc-900 font-semibold text-white"
              : "font-medium text-zinc-600 hover:text-zinc-900")
          }
        >
          <span>More</span>
        </button>
      </nav>
    </>
  );
}

