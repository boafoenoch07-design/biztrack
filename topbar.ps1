@'
"use client";

import { useEffect, useState } from "react";
import { ViewEnvironment } from "@/types/finance";
import { useEnvironment } from "./EnvironmentContext";
import NotificationsBell from "./NotificationsBell";
import TopbarAccount from "./TopbarAccount";

const options: { value: ViewEnvironment; label: string }[] = [
  { value: "personal", label: "Personal" },
  { value: "business", label: "Business" },
  { value: "combined", label: "Combined" },
];

export default function Topbar({ onMenuClick }: { onMenuClick?: () => void }) {
  void onMenuClick;
  const { environment, setEnvironment } = useEnvironment();
  const [online, setOnline] = useState(true);

  useEffect(() => {
    setOnline(navigator.onLine);
    const goOnline = () => setOnline(true);
    const goOffline = () => setOnline(false);

    window.addEventListener("online", goOnline);
    window.addEventListener("offline", goOffline);
    return () => {
      window.removeEventListener("online", goOnline);
      window.removeEventListener("offline", goOffline);
    };
  }, []);

  return (
    <header className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 bg-white px-4 py-3 sm:px-8">
      <div className="flex items-center gap-2.5">
        <span
          className={
            "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium " +
            (online
              ? "bg-emerald-50 text-emerald-700"
              : "bg-amber-50 text-amber-700")
          }
        >
          <span
            className={
              "h-1.5 w-1.5 rounded-full " +
              (online ? "bg-emerald-500" : "bg-amber-500")
            }
          />
          {online ? "Synced" : "Offline"}
        </span>
        <NotificationsBell environment={environment} />
      </div>

      <div className="order-2 md:order-3">
        <TopbarAccount />
      </div>

      <div className="order-3 w-full sm:w-auto md:order-2">
        <div className="inline-flex rounded-lg bg-zinc-100 p-1">
          {options.map((opt) => {
            const active = environment === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => setEnvironment(opt.value)}
                className={
                  "rounded-md px-3 py-1.5 text-xs font-semibold transition sm:text-sm " +
                  (active
                    ? "bg-zinc-900 text-white shadow-sm"
                    : "text-zinc-600 hover:text-zinc-900")
                }
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
}
'@ | Set-Content -Path "src/components/layout/Topbar.tsx" -Encoding UTF8

Remove-Item fix-topbar.ps1 -ErrorAction SilentlyContinue
npm run build
git add .
git commit -m "Replace topbar Menu with Settings icon and Profile picture"
git push