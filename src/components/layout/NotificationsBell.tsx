"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { formatCurrency } from "@/lib/format";
import { getBudgets } from "@/services/budgets";
import { getDebts } from "@/services/debts";
import { getInventoryItems } from "@/services/inventory";
import { getInvoices } from "@/services/invoices";
import { getRecurringRules } from "@/services/recurring";
import { getSavingsGoals } from "@/services/savings";
import { getTransactions } from "@/services/transactions";
import { ViewEnvironment } from "@/types/finance";
import { useEnvironment } from "./EnvironmentContext";

interface NotificationItem {
  id: string;
  title: string;
  detail: string;
  href: string;
  level: "danger" | "warning" | "success" | "info";
}

const READ_STORAGE_KEY = "biztrack:read-notifications";

function loadReadIds(): string[] {
  try {
    const raw = localStorage.getItem(READ_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

function saveReadIds(ids: string[]) {
  try {
    localStorage.setItem(READ_STORAGE_KEY, JSON.stringify(ids.slice(-100)));
  } catch {
    // Ignore storage errors
  }
}

export default function NotificationsBell({
  environment,
}: {
  environment: ViewEnvironment;
}) {
  const { activeBusinessId } = useEnvironment();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [readIds, setReadIds] = useState<string[]>([]);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setReadIds(loadReadIds());
  }, []);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  useEffect(() => {
    let active = true;
    const now = new Date();
    const currentMonth = now.toISOString().slice(0, 7);
    const todayStr = now.toISOString().slice(0, 10);
    const useBiz = environment !== "personal" && Boolean(activeBusinessId);

    Promise.all([
      getTransactions(environment),
      getBudgets(environment, currentMonth),
      getDebts(environment),
      getSavingsGoals(environment),
      getRecurringRules(environment, activeBusinessId).catch(() => []),
      useBiz ? getInventoryItems(activeBusinessId).catch(() => []) : Promise.resolve([]),
      useBiz ? getInvoices(activeBusinessId).catch(() => []) : Promise.resolve([]),
    ])
      .then(([txs, budgets, debts, savings, recurring, inventory, invoices]) => {
        if (!active) return;
        const next: NotificationItem[] = [];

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
              next.push({
                id: "b-over-" + b.id + "-" + b.month,
                title: b.category + " budget exceeded",
                detail: "Over by " + formatCurrency(spent - b.limitAmount),
                href: "/budgets",
                level: "danger",
              });
            } else if (pct >= 80) {
              next.push({
                id: "b-warn-" + b.id + "-" + b.month,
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
            next.push({
              id: "d-due-" + d.id + "-" + d.dueDate,
              title: "Debt due: " + d.counterparty,
              detail: formatCurrency(remaining) + " remaining (Due " + d.dueDate + ")",
              href: "/debts",
              level: "danger",
            });
          }
        });

        recurring
          .filter((r) => r.active && r.nextRunDate <= todayStr)
          .forEach((r) => {
            next.push({
              id: "rec-" + r.id + "-" + r.nextRunDate,
              title: "Recurring due: " + r.description,
              detail: formatCurrency(r.amount) + " (" + r.frequency + ")",
              href: "/recurring",
              level: "info",
            });
          });

        inventory
          .filter((i) => i.quantity <= i.lowStockThreshold)
          .forEach((i) => {
            next.push({
              id: "inv-low-" + i.id + "-" + i.quantity,
              title: "Low stock: " + i.name,
              detail: i.quantity + " left (alert at " + i.lowStockThreshold + ")",
              href: "/inventory",
              level: "warning",
            });
          });

        invoices
          .filter((inv) => inv.status !== "paid")
          .forEach((inv) => {
            const isOverdue = inv.dueDate && inv.dueDate < todayStr;
            next.push({
              id: "inv-due-" + inv.id + "-" + inv.status,
              title: (isOverdue ? "Overdue invoice: " : "Unpaid invoice: ") + inv.customerName,
              detail: inv.invoiceNumber + " Â· " + formatCurrency(inv.totalAmount),
              href: "/invoices",
              level: isOverdue ? "danger" : "info",
            });
          });

        savings.forEach((s) => {
          if (s.currentAmount >= s.targetAmount) {
            next.push({
              id: "s-done-" + s.id,
              title: "Goal reached: " + s.name,
              detail: formatCurrency(s.currentAmount) + " saved",
              href: "/savings",
              level: "success",
            });
          }
        });

        setItems(next);
      })
      .catch(() => {
        if (active) setItems([]);
      });

    return () => {
      active = false;
    };
  }, [environment, activeBusinessId]);

  const unreadCount = items.filter((item) => !readIds.includes(item.id)).length;

  function markRead(id: string) {
    if (readIds.includes(id)) return;
    const next = [...readIds, id];
    setReadIds(next);
    saveReadIds(next);
  }

  function markAllRead() {
    const next = Array.from(new Set([...readIds, ...items.map((i) => i.id)]));
    setReadIds(next);
    saveReadIds(next);
  }

  return (
    <div className="relative" ref={panelRef}>
      <button
        type="button"
        aria-label="Notifications"
        onClick={() => setOpen((v) => !v)}
        className="relative flex h-9 w-9 items-center justify-center rounded-full border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-100 active:scale-95"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" className="h-4.5 w-4.5">
          <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
          <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
        </svg>
        {unreadCount > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">
            {unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 z-50 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-2xl border border-zinc-200 bg-white p-3.5 shadow-xl">
          <div className="flex items-center justify-between border-b border-zinc-100 pb-2.5">
            <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
              Notifications
            </span>
            <div className="flex items-center gap-3">
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={markAllRead}
                  className="text-xs font-semibold text-emerald-600 hover:underline"
                >
                  Mark all read
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="text-xs text-zinc-400 hover:text-zinc-700"
              >
                Close
              </button>
            </div>
          </div>

          {items.length === 0 ? (
            <p className="py-6 text-center text-xs text-zinc-500">
              You&apos;re all caught upâ€”no notifications right now.
            </p>
          ) : (
            <div className="mt-2.5 max-h-72 space-y-2 overflow-y-auto">
              {items.map((item) => {
                const isRead = readIds.includes(item.id);
                const tone =
                  item.level === "danger"
                    ? "border-rose-200 bg-rose-50 text-rose-800"
                    : item.level === "warning"
                    ? "border-amber-200 bg-amber-50 text-amber-800"
                    : item.level === "success"
                    ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                    : "border-sky-200 bg-sky-50 text-sky-800";

                return (
                  <Link
                    key={item.id}
                    href={item.href}
                    onClick={() => {
                      markRead(item.id);
                      setOpen(false);
                    }}
                    className={`block rounded-xl border p-2.5 text-xs transition hover:opacity-90 ${tone} ${
                      isRead ? "opacity-60" : ""
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-semibold">{item.title}</p>
                      {!isRead && (
                        <span className="h-2 w-2 shrink-0 rounded-full bg-current" />
                      )}
                    </div>
                    <p className="mt-0.5 opacity-90">{item.detail}</p>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
