"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import SummaryCards from "@/components/dashboard/SummaryCards";
import { useEnvironment } from "@/components/layout/EnvironmentContext";
import { formatCurrency } from "@/lib/format";
import { getCached, setCached } from "@/lib/swrCache";
import { BudgetRow, getBudgets } from "@/services/budgets";
import { getDebts } from "@/services/debts";
import { getSavingsGoals } from "@/services/savings";
import { getTransactions } from "@/services/transactions";
import { Debt, SavingsGoal, Transaction } from "@/types/finance";

export default function DashboardPage() {
  const { environment } = useEnvironment();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [budgets, setBudgets] = useState<BudgetRow[]>([]);
  const [savings, setSavings] = useState<SavingsGoal[]>([]);
  const [debts, setDebts] = useState<Debt[]>([]);
  const [recentMonths, setRecentMonths] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const now = new Date();
    const currentMonth = now.toISOString().slice(0, 7);

    const monthKeys: string[] = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, "0");
      monthKeys.push(y + "-" + m);
    }
    setRecentMonths(monthKeys);
    const cacheKey = "dash:" + environment;
    const cached = getCached<{
      transactions: Transaction[];
      budgets: BudgetRow[];
      savings: SavingsGoal[];
      debts: Debt[];
    }>(cacheKey);

    if (cached) {
      setTransactions(cached.transactions);
      setBudgets(cached.budgets);
      setSavings(cached.savings);
      setDebts(cached.debts);
      setLoading(false);
    } else {
      setLoading(true);
    }

    Promise.all([
      getTransactions(environment),
      getBudgets(environment, currentMonth),
      getSavingsGoals(environment),
      getDebts(environment),
    ])
      .then(([txData, budgetData, savingsData, debtData]) => {
        if (active) {
          setTransactions(txData);
          setBudgets(budgetData);
          setSavings(savingsData);
          setDebts(debtData);
          setCached(cacheKey, {
            transactions: txData,
            budgets: budgetData,
            savings: savingsData,
            debts: debtData,
          });
        }
      })
      .catch(() => {
        if (active) {
          setTransactions([]);
          setBudgets([]);
          setSavings([]);
          setDebts([]);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [environment]);

  const totalIncome = transactions
    .filter((t) => t.type === "income")
    .reduce((sum, t) => sum + t.amount, 0);

  const totalExpenses = transactions
    .filter((t) => t.type === "expense")
    .reduce((sum, t) => sum + t.amount, 0);

  const totalSavings = savings.reduce((sum, s) => sum + s.currentAmount, 0);

  const totalDebtOwed = debts
    .filter((d) => d.kind !== "receivable")
    .reduce((sum, d) => sum + Math.max(0, d.totalAmount - d.paidAmount), 0);

  const monthlySeries = recentMonths.map((ym) => {
    const inc = transactions
      .filter((t) => t.type === "income" && t.date.startsWith(ym))
      .reduce((s, t) => s + t.amount, 0);
    const exp = transactions
      .filter((t) => t.type === "expense" && t.date.startsWith(ym))
      .reduce((s, t) => s + t.amount, 0);
    return { ym, label: ym.slice(5), inc, exp };
  });
  const maxBar = Math.max(1, ...monthlySeries.flatMap((m) => [m.inc, m.exp]));

  const headingMap = {
    personal: "Personal Overview",
    business: "Business Overview",
    combined: "Combined Overview",
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
            {headingMap[environment]}
          </h1>
          <p className="mt-0.5 text-sm text-zinc-600">
            {environment === "combined"
              ? "Aggregated personal and business records."
              : "Isolated " + environment + " financial records."}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/reports"
            className="inline-flex items-center rounded-xl border border-zinc-200 bg-white px-3.5 py-2 text-sm font-medium text-zinc-700 transition hover:bg-zinc-50"
          >
            Reports
          </Link>
        </div>
      </div>

      <SummaryCards
        environment={environment}
        income={totalIncome}
        expenses={totalExpenses}
        savings={totalSavings}
        debtOwed={totalDebtOwed}
      />

      {/* 6-Month Cash Flow Chart */}
      <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-zinc-900">6-Month Cash Flow</h2>
          <div className="flex items-center gap-4 text-xs text-zinc-500">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" />
              Income
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-rose-500" />
              Expenses
            </span>
          </div>
        </div>

        {loading ? (
          <div className="mt-4 h-32 animate-pulse rounded-xl bg-zinc-100" />
        ) : (
          <div className="mt-5 grid grid-cols-6 items-end gap-2 sm:gap-4" style={{ height: "140px" }}>
            {monthlySeries.map((m) => {
              const incH = m.inc > 0 ? Math.max(8, Math.round((m.inc / maxBar) * 100)) : 4;
              const expH = m.exp > 0 ? Math.max(8, Math.round((m.exp / maxBar) * 100)) : 4;
              return (
                <div key={m.ym} className="flex h-full flex-col items-center justify-end gap-1.5">
                  <div className="flex h-full w-full items-end justify-center gap-1">
                    <div
                      title={"Income: " + formatCurrency(m.inc)}
                      className="w-2.5 rounded-t bg-emerald-500 transition-all sm:w-4"
                      style={{ height: incH + "%" }}
                    />
                    <div
                      title={"Expenses: " + formatCurrency(m.exp)}
                      className="w-2.5 rounded-t bg-rose-500 transition-all sm:w-4"
                      style={{ height: expH + "%" }}
                    />
                  </div>
                  <span className="text-xs font-medium text-zinc-500">{m.label}</span>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-zinc-900">Recent Transactions</h2>
            <Link href="/transactions" className="text-xs font-semibold text-emerald-600 hover:underline">
              View all
            </Link>
          </div>

          {loading ? (
            <div className="mt-4 space-y-3">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-12 animate-pulse rounded-xl bg-zinc-100" />
              ))}
            </div>
          ) : transactions.length === 0 ? (
            <div className="mt-4 rounded-xl border border-dashed border-zinc-200 p-6 text-center">
              <p className="text-sm text-zinc-500">No transactions yet.</p>
              <Link
                href="/transactions"
                className="mt-3 inline-flex rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white"
              >
                Add your first transaction
              </Link>
            </div>
          ) : (
            <div className="mt-4 divide-y divide-zinc-100">
              {transactions.slice(0, 5).map((tx) => (
                <div key={tx.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className={
                        "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-bold " +
                        (tx.type === "income"
                          ? "bg-emerald-50 text-emerald-600"
                          : tx.type === "expense"
                          ? "bg-rose-50 text-rose-600"
                          : "bg-blue-50 text-blue-600")
                      }
                    >
                      {tx.type === "income" ? "+" : tx.type === "expense" ? "-" : "~"}
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="truncate text-sm font-medium text-zinc-900">{tx.description}</p>
                        {environment === "combined" && (
                          <span className="shrink-0 rounded bg-zinc-100 px-1.5 py-0.5 text-xs capitalize text-zinc-600">
                            {tx.environment}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-zinc-500">
                        {tx.category} Â· {tx.date}
                      </p>
                    </div>
                  </div>
                  <span
                    className={
                      "shrink-0 text-sm font-semibold " +
                      (tx.type === "income"
                        ? "text-emerald-600"
                        : tx.type === "expense"
                        ? "text-rose-600"
                        : "text-blue-600")
                    }
                  >
                    {tx.type === "income" ? "+" : tx.type === "expense" ? "-" : ""}
                    {formatCurrency(tx.amount)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-zinc-900">Monthly Budgets</h2>
            <Link href="/budgets" className="text-xs font-semibold text-emerald-600 hover:underline">
              Manage
            </Link>
          </div>

          {loading ? (
            <div className="mt-4 space-y-3">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-12 animate-pulse rounded-xl bg-zinc-100" />
              ))}
            </div>
          ) : budgets.length === 0 ? (
            <div className="mt-4 rounded-xl border border-dashed border-zinc-200 p-6 text-center">
              <p className="text-sm text-zinc-500">No budgets set for this month.</p>
              <Link
                href="/budgets"
                className="mt-3 inline-flex rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white"
              >
                Create a budget
              </Link>
            </div>
          ) : (
            <div className="mt-4 space-y-4">
              {budgets.map((b) => {
                const spent = transactions
                  .filter(
                    (tx) =>
                      tx.environment === b.environment &&
                      tx.type === "expense" &&
                      tx.category.toLowerCase() === b.category.toLowerCase() &&
                      tx.date.startsWith(b.month)
                  )
                  .reduce((sum, tx) => sum + tx.amount, 0);
                const pct =
                  b.limitAmount > 0
                    ? Math.min(100, Math.round((spent / b.limitAmount) * 100))
                    : 0;
                const isOver = spent > b.limitAmount;

                return (
                  <div key={b.id}>
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium text-zinc-800">{b.category}</span>
                      <span className={isOver ? "font-semibold text-rose-600" : "text-zinc-500"}>
                        {formatCurrency(spent)} / {formatCurrency(b.limitAmount)} ({pct}%)
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-zinc-100">
                      <div
                        className={
                          "h-2 rounded-full transition-all " +
                          (isOver ? "bg-rose-500" : "bg-emerald-500")
                        }
                        style={{ width: pct + "%" }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}


