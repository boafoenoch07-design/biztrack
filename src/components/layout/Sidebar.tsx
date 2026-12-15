"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

const navItems = [
  { name: "Dashboard", href: "/dashboard" },
  { name: "Transactions", href: "/transactions" },
  { name: "Budgets", href: "/budgets" },
  { name: "Savings", href: "/savings" },
  { name: "Debts", href: "/debts" },
  { name: "Inventory", href: "/inventory" },
  { name: "Invoices", href: "/invoices" },
  { name: "Recurring", href: "/recurring" },
  { name: "Reports", href: "/reports" }, { name: "Settings", href: "/settings" },
];

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function Sidebar({ isOpen, onClose }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const supabase = createClient();

  async function handleLogout() {
    await supabase.auth.signOut();
    onClose();
    router.push("/login");
    router.refresh();
  }

  const content = (
    <div className="flex h-full flex-col justify-between p-5">
      <div>
        <div className="mb-8 flex items-center justify-between">
          <Link
            href="/dashboard"
            onClick={onClose}
            className="text-2xl font-bold tracking-tight text-zinc-900"
          >
            BizTrack
          </Link>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-zinc-500 hover:bg-zinc-100 md:hidden"
            aria-label="Close menu"
          >
            X
          </button>
        </div>

        <nav className="space-y-1">
          {navItems.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onClose}
                className={
                  "block rounded-lg px-3 py-2 text-sm font-medium transition " +
                  (isActive
                    ? "bg-zinc-900 text-white"
                    : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900")
                }
              >
                {item.name}
              </Link>
            );
          })}
        </nav>
      </div>

      <button
        type="button"
        onClick={handleLogout}
        className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-center text-sm font-medium text-zinc-700 hover:bg-zinc-100"
      >
        Log out
      </button>
    </div>
  );

  return (
    <>
      <aside className="hidden w-64 shrink-0 border-r border-zinc-200 bg-white md:block">
        {content}
      </aside>

      {isOpen && (
        <div className="fixed inset-0 z-40 flex md:hidden">
          <div className="fixed inset-0 bg-black/40" onClick={onClose} />
          <aside className="relative z-50 w-64 bg-white shadow-xl">{content}</aside>
        </div>
      )}
    </>
  );
}


