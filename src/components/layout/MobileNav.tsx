"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home,
  ArrowLeftRight,
  BarChart3,
  LayoutGrid,
  X,
  Wallet,
  PiggyBank,
  CreditCard,
  Package,
  FileText,
  Repeat,
  Settings,
} from "lucide-react";

const MORE_ITEMS = [
  { href: "/budgets", label: "Budgets", icon: Wallet },
  { href: "/savings", label: "Savings", icon: PiggyBank },
  { href: "/debts", label: "Debts", icon: CreditCard },
  { href: "/inventory", label: "Inventory", icon: Package },
  { href: "/invoices", label: "Invoices", icon: FileText },
  { href: "/recurring", label: "Recurring", icon: Repeat },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function MobileNav() {
  const pathname = usePathname();
  const [moreOpen, setMoreOpen] = useState(false);

  const isHome = pathname === "/dashboard" || pathname === "/";
  const isTxns = pathname.startsWith("/transactions");
  const isReports = pathname.startsWith("/reports");
  const isMoreActive = MORE_ITEMS.some((item) => pathname.startsWith(item.href));

  return (
    <>
      {moreOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <button
            type="button"
            aria-label="Close menu"
            onClick={() => setMoreOpen(false)}
            className="absolute inset-0 bg-black/50 backdrop-blur-[1px]"
          />
          <div className="absolute bottom-0 left-0 right-0 rounded-t-3xl bg-white dark:bg-[#1e2736] border-t border-slate-200 dark:border-[#2f3b4e] p-5 pb-8 shadow-2xl">
            <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-slate-300 dark:bg-slate-600" />
            <div className="mb-4 flex items-center justify-between">
              <span className="text-base font-semibold text-slate-900 dark:text-[#e6edf5]">
                More
              </span>
              <button
                type="button"
                onClick={() => setMoreOpen(false)}
                className="rounded-full p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="grid grid-cols-4 gap-3">
              {MORE_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMoreOpen(false)}
                    className={`flex flex-col items-center justify-center gap-1.5 rounded-2xl p-3 text-center transition active:scale-95 ${
                      active
                        ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400"
                        : "bg-slate-50 text-slate-700 hover:bg-slate-100 dark:bg-[#151c28] dark:text-slate-300"
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                    <span className="text-[11px] font-medium leading-tight">
                      {item.label}
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      )}

      <nav className="fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur-md dark:border-[#2f3b4e] dark:bg-[#1e2736]/95 md:hidden pb-[env(safe-area-inset-bottom)]">
        <div className="grid h-16 grid-cols-4 items-center">
          <Link
            href="/dashboard"
            onClick={() => setMoreOpen(false)}
            className={`flex flex-col items-center justify-center gap-1 py-2 transition active:scale-95 ${
              isHome
                ? "text-emerald-600 dark:text-emerald-400"
                : "text-slate-500 dark:text-slate-400"
            }`}
          >
            <Home className="h-5 w-5" />
            <span className="text-[11px] font-medium">Home</span>
          </Link>

          <Link
            href="/transactions"
            onClick={() => setMoreOpen(false)}
            className={`flex flex-col items-center justify-center gap-1 py-2 transition active:scale-95 ${
              isTxns
                ? "text-emerald-600 dark:text-emerald-400"
                : "text-slate-500 dark:text-slate-400"
            }`}
          >
            <ArrowLeftRight className="h-5 w-5" />
            <span className="text-[11px] font-medium">Txns</span>
          </Link>

          <Link
            href="/reports"
            onClick={() => setMoreOpen(false)}
            className={`flex flex-col items-center justify-center gap-1 py-2 transition active:scale-95 ${
              isReports
                ? "text-emerald-600 dark:text-emerald-400"
                : "text-slate-500 dark:text-slate-400"
            }`}
          >
            <BarChart3 className="h-5 w-5" />
            <span className="text-[11px] font-medium">Reports</span>
          </Link>

          <button
            type="button"
            onClick={() => setMoreOpen((v) => !v)}
            className={`flex flex-col items-center justify-center gap-1 py-2 transition active:scale-95 ${
              moreOpen || isMoreActive
                ? "text-emerald-600 dark:text-emerald-400"
                : "text-slate-500 dark:text-slate-400"
            }`}
          >
            <LayoutGrid className="h-5 w-5" />
            <span className="text-[11px] font-medium">More</span>
          </button>
        </div>
      </nav>
    </>
  );
}

export default MobileNav;
