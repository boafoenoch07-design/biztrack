"use client";

import { useEffect, useState } from "react";
import { ViewEnvironment } from "@/types/finance";
import { useEnvironment } from "./EnvironmentContext";
import NotificationsBell from "./NotificationsBell";
import SettingsMenu from "./SettingsMenu";
import TopbarAccount from "./TopbarAccount";

const options: { value: ViewEnvironment; label: string }[] = [
  { value: "personal", label: "Personal" },
  { value: "business", label: "Business" },
  { value: "combined", label: "Combined" },
];

export default function Topbar({ onMenuClick }: { onMenuClick?: () => void }) {
  void onMenuClick;
  const {
    environment,
    setEnvironment,
    businesses,
    activeBusinessId,
    setActiveBusinessId,
    addBusiness,
  } = useEnvironment();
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

  async function handleBusinessChange(val: string) {
    if (val === "__new__") {
      const name = window.prompt("Enter new business name:");
      if (name && name.trim()) {
        await addBusiness(name.trim());
      }
      return;
    }
    setActiveBusinessId(val);
  }

  return (
    <header className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 bg-white px-4 py-3 sm:px-8">
      <div className="flex items-center gap-2.5">
        <SettingsMenu />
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
      </div>

      <div className="order-2 flex items-center gap-2.5 md:order-3">
        <NotificationsBell environment={environment} />
        <TopbarAccount />
      </div>

      <div className="order-3 flex w-full flex-wrap items-center gap-2 sm:w-auto md:order-2">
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

        {environment === "business" && businesses.length > 0 && (
          <select
            aria-label="Active Business Workspace"
            value={activeBusinessId}
            onChange={(e) => void handleBusinessChange(e.target.value)}
            className="h-9 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs font-semibold text-zinc-800 sm:text-sm"
          >
            {businesses.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
            <option value="__new__">+ New Business</option>
          </select>
        )}
      </div>
    </header>
  );
}
