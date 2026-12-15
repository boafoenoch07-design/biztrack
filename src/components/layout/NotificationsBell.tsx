"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { formatCurrency } from "@/lib/format";
import { getBudgets } from "@/services/budgets";
import { getDebts } from "@/services/debts";
import { getSavingsGoals } from "@/services/savings";
import { getTransactions } from "@/services/transactions";
import { ViewEnvironment } from "@/types/finance";

interface AlertItem {
  id: string;
  title: string;
  detail: string;
  href: string;
  level: "danger" | "warning" | "success";
}

export default function NotificationsBell({
  environment,
}: {
  environment: ViewEnvironment;
}) {
  const [open, setOpen] = useState(false);
  const [alerts, setAlerts] = useState<AlertItem[]>([]);

  useEffect(() => {
    let active = true;
    const now = new Date();
    const currentMonth = now.toISOString().slice(0, 7);
    const todayStr = now.toISOString().slice(0, 10);

    Promise.all([
      getTransactions(environment),
      getBudgets(environment, currentMonth),
      getDebts(environment),
      getSavingsGoals(environment),
    ])
      .then(([txs, budgets, debts, savings]) => {
        if (!active) return;
        const nextAlerts: AlertItem[] = [];

        budgets.forEach((b) => {
          const spent = txs
            .filter(
              (t) =>
                t.environment === b.environment &&
                t.type === "expense" &&
                t.category.toLowerCase() === b.category.toLowerCase() &&
                t.date.startsWith(b.month)
            )
            .reduce((sum, t) => sum + t.amount, 0);

          if (b.limitAmount > 0) {
            const pct = Math.round((spent / b.limitAmount) * 100);
            if (spent > b.limitAmount) {
              nextAlerts.push({
                id: "b-over-" + b.id,
                title: b.category + " budget exceeded",
                detail: "Over by " + formatCurrency(spent - b.limitAmount),
                href: "/budgets",
                level: "danger",
              });
            } else if (pct >= 80) {
              nextAlerts.push({
                id: "b-warn-" + b.id,
                title: b.category + " budget at " + pct + "%",
                detail: formatCurrency(b.limitAmount - spent) + " remaining",
                href: "/budgets",
                level: "warning",
              });
            }
          }
        });

        debts.forEach((d) => {
          const remaining = Math.max(0, d.totalAmount - d.paidAmount);
          if (remaining > 0 && d.dueDate && d.dueDate <= todayStr) {
            nextAlerts.push({
              id: "d-due-" + d.id,
              title: "Debt due: " + d.counterparty,
              detail: formatCurrency(remaining) + " remaining (Due " + d.dueDate + ")",
              href: "/debts",
              level: "danger",
            });
          }
        });

        savings.forEach((s) => {
          if (s.currentAmount >= s.targetAmount) {
            nextAlerts.push({
              id: "s-done-" + s.id,
              title: "Goal reached: " + s.name,
              detail: formatCurrency(s.currentAmount) + " saved",
              href: "/savings",
              level: "success",
            });
          }
        });

        setAlerts(nextAlerts);
      })
      .catch(() => {
        if (active) setAlerts([]);
      });

    return () => {
      active = false;
    };
  }, [environment]);

  return (
    <div className="relative">
      <button
        type="button"
        aria-label="Financial Alerts"
        onClick={() => setOpen(!open)}
        className="relative flex h-9 w-9 items-center justify-center rounded-full border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-100 active:scale-95"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" className="h-4.5 w-4.5">
          <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
          <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
        </svg>
        {alerts.length > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">
            {alerts.length}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 z-50 mt-2 w-72 rounded-xl border border-zinc-200 bg-white p-3 shadow-lg">
          <div className="flex items-center justify-between border-b border-zinc-100 pb-2">
            <span className="text-xs font-semibold uppercase text-zinc-500">
              Financial Alerts
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="text-xs text-zinc-400 hover:text-zinc-700"
            >
              Close
            </button>
          </div>

          {alerts.length === 0 ? (
            <p className="py-4 text-center text-xs text-zinc-500">
              All clearâ€”no alerts right now.
            </p>
          ) : (
            <div className="mt-2 max-h-64 space-y-2 overflow-y-auto">
              {alerts.map((a) => (
                <Link
                  key={a.id}
                  href={a.href}
                  onClick={() => setOpen(false)}
                  className={
                    "block rounded-lg border p-2.5 text-xs transition hover:opacity-90 " +
                    (a.level === "danger"
                      ? "border-rose-200 bg-rose-50 text-rose-800"
                      : a.level === "warning"
                      ? "border-amber-200 bg-amber-50 text-amber-800"
                      : "border-emerald-200 bg-emerald-50 text-emerald-800")
                  }
                >
                  <p className="font-semibold">{a.title}</p>
                  <p className="mt-0.5 opacity-90">{a.detail}</p>
                </Link>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
