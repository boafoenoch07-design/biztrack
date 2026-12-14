"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";

const items = [
  { label: "Profile & account", href: "/settings#profile" },
  { label: "Business preferences", href: "/settings#business" },
  { label: "Appearance", href: "/settings#appearance" },
  { label: "Notifications", href: "/settings#notifications" },
];

export default function SettingsMenu() {
  const pathname = usePathname();
  const [supabase] = useState(() => createClient());
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  async function signOut() {
    setOpen(false);
    await supabase.auth.signOut();
    window.location.assign("/login");
  }

  const isSettings = pathname === "/settings";

  return (
    <div className="relative" ref={menuRef}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Settings"
        title="Settings"
        className={`flex h-9 w-9 items-center justify-center rounded-full border transition-colors ${
          isSettings || open
            ? "border-emerald-500 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"
            : "border-gray-200 bg-white text-gray-700 hover:bg-gray-50 dark:border-[#2f3b4e] dark:bg-[#1e2736] dark:text-[#cbd5e1]"
        }`}
      >
        <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
          />
          <circle cx="12" cy="12" r="3" />
        </svg>
      </button>

      {open && (
        <div className="absolute left-0 z-50 mt-2 w-56 rounded-2xl border border-gray-200 bg-white p-2 shadow-lg dark:border-[#2f3b4e] dark:bg-[#1e2736]">
          <p className="px-3 py-1.5 text-xs font-semibold uppercase tracking-wide text-gray-400 dark:text-[#8394ad]">
            Settings
          </p>
          <div className="space-y-0.5 text-sm">
            {items.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className="flex w-full items-center rounded-xl px-3 py-2 font-medium text-gray-700 hover:bg-gray-100 dark:text-[#cbd5e1] dark:hover:bg-[#263142]"
              >
                {item.label}
              </Link>
            ))}
          </div>
          <div className="my-1.5 border-t border-gray-100 dark:border-[#2f3b4e]" />
          <Link
            href="/settings"
            onClick={() => setOpen(false)}
            className="flex w-full items-center rounded-xl px-3 py-2 text-sm font-medium text-emerald-600 hover:bg-gray-100 dark:text-emerald-400 dark:hover:bg-[#263142]"
          >
            Open all settings
          </Link>
          <button
            type="button"
            onClick={() => void signOut()}
            className="flex w-full items-center rounded-xl px-3 py-2 text-left text-sm font-medium text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/30"
          >
            Sign out
          </button>
        </div>
      )}
    </div>
  );
}
