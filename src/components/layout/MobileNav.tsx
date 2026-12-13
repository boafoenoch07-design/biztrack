"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const tabs = [
  { name: "Home", href: "/dashboard" },
  { name: "Txns", href: "/transactions" },
  { name: "Budgets", href: "/budgets" },
  { name: "Savings", href: "/savings" },
  { name: "Debts", href: "/debts" },
];

export default function MobileNav() {
  const pathname = usePathname();

  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-zinc-200 bg-white/95 px-2 py-2.5 backdrop-blur md:hidden">
      {tabs.map((tab) => {
        const active = pathname === tab.href;
        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={
              "rounded-lg px-2.5 py-1.5 text-xs transition " +
              (active
                ? "bg-zinc-900 font-semibold text-white"
                : "font-medium text-zinc-500 hover:text-zinc-900")
            }
          >
            {tab.name}
          </Link>
        );
      })}
    </nav>
  );
}
