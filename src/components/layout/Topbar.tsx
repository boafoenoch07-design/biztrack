"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { ViewEnvironment } from "@/types/finance";
import BizTrackLogo from "./BizTrackLogo";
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
  const {
    environment,
    setEnvironment,
    businesses,
    activeBusinessId,
    setActiveBusinessId,
    addBusiness,
  } = useEnvironment();
  const [online, setOnline] = useState(true);
  const [firstName, setFirstName] = useState("");
  const [newBizOpen, setNewBizOpen] = useState(false);
  const [newBizName, setNewBizName] = useState("");
  const [creatingBiz, setCreatingBiz] = useState(false);

  useEffect(() => {
    setOnline(navigator.onLine);
    const goOnline = () => setOnline(true);
    const goOffline = () => setOnline(false);

    window.addEventListener("online", goOnline);
    window.addEventListener("offline", goOffline);

    let active = true;
    const supabase = createClient();
    supabase.auth.getUser().then(async ({ data }) => {
      if (!active || !data.user) return;
      const meta = data.user.user_metadata ?? {};
      const rawName =
        (typeof meta.display_name === "string" && meta.display_name) ||
        (typeof meta.full_name === "string" && meta.full_name) ||
        (data.user.email?.split("@")[0] ?? "");

      const { data: profile } = await supabase
        .from("profiles")
        .select("full_name")
        .eq("id", data.user.id)
        .maybeSingle();

      if (!active) return;
      const chosen = (profile?.full_name || rawName).trim();
      if (chosen) {
        const first = chosen.split(/\s+/)[0];
        setFirstName(first.charAt(0).toUpperCase() + first.slice(1));
      }
    });

    return () => {
      active = false;
      window.removeEventListener("online", goOnline);
      window.removeEventListener("offline", goOffline);
    };
  }, []);

  function handleBusinessChange(val: string) {
    if (val === "__new__") {
      setNewBizName("");
      setNewBizOpen(true);
      return;
    }
    setActiveBusinessId(val);
  }

  async function handleCreateBusiness(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = newBizName.trim();
    if (!trimmed || creatingBiz) return;
    setCreatingBiz(true);
    try {
      await addBusiness(trimmed);
      setNewBizOpen(false);
      setNewBizName("");
    } finally {
      setCreatingBiz(false);
    }
  }

  return (
    <>
      <header className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 bg-white/95 px-4 pb-2 pt-[max(0.5rem,env(safe-area-inset-top))] backdrop-blur-md sm:px-8">
        <div className="flex items-center gap-2.5">
          <BizTrackLogo className="h-8 w-8 shrink-0 rounded-xl shadow-sm" />
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-zinc-900">
              {firstName ? `Hello ${firstName}` : "Hello"}
            </span>
            <span
              title={online ? "Synced" : "Offline"}
              aria-label={online ? "Synced" : "Offline"}
              className={
                "h-2 w-2 rounded-full " +
                (online ? "bg-emerald-500" : "bg-amber-500")
              }
            />
          </div>
        </div>

        <div className="order-2 flex items-center gap-2 md:order-3">
          <NotificationsBell environment={environment} />
          <TopbarAccount />
        </div>

        <div className="order-3 flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center md:order-2">
          <div className="grid w-full grid-cols-3 rounded-xl bg-zinc-100 p-1 sm:inline-flex sm:w-auto">
            {options.map((opt) => {
              const active = environment === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setEnvironment(opt.value)}
                  className={
                    "rounded-lg px-3 py-1.5 text-center text-xs font-semibold transition active:scale-95 sm:text-sm " +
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
              onChange={(e) => handleBusinessChange(e.target.value)}
              className="h-9 w-full rounded-xl border border-zinc-200 bg-white px-3 text-xs font-semibold text-zinc-800 sm:w-auto sm:text-sm"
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

      {newBizOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 backdrop-blur-[1px] sm:items-center sm:p-4">
          <form
            onSubmit={handleCreateBusiness}
            className="w-full rounded-t-3xl border border-zinc-200 bg-white p-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-2xl sm:max-w-md sm:rounded-2xl sm:pb-5"
          >
            <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-zinc-300 sm:hidden" />
            <h2 className="text-base font-semibold text-zinc-900">
              Create Business Workspace
            </h2>
            <p className="mt-1 text-xs text-zinc-500">
              Keep inventory, invoices, and cash flow isolated for this business.
            </p>
            <input
              type="text"
              autoFocus
              required
              value={newBizName}
              onChange={(e) => setNewBizName(e.target.value)}
              placeholder="e.g. Boafo Ventures"
              className="mt-4 w-full rounded-xl border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-zinc-900 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
            />
            <div className="mt-4 flex gap-2.5">
              <button
                type="button"
                onClick={() => setNewBizOpen(false)}
                className="flex-1 rounded-xl border border-zinc-200 px-4 py-2.5 text-sm font-semibold text-zinc-700 hover:bg-zinc-50 active:scale-95"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={creatingBiz || !newBizName.trim()}
                className="flex-1 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50 active:scale-95"
              >
                {creatingBiz ? "Creating..." : "Create"}
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
