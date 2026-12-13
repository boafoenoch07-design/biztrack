"use client";

import { useEffect, useState } from "react";
import { useEnvironment } from "@/components/layout/EnvironmentContext";
import { formatCurrency } from "@/lib/format";
import { getDebts } from "@/services/debts";
import { getSavingsGoals } from "@/services/savings";
import { getTransactions } from "@/services/transactions";
import { Debt, SavingsGoal, Transaction } from "@/types/finance";

export default function ReportsPage() {
  const { environment } = useEnvironment();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [savings, setSavings] = useState<SavingsGoal[]>([]);
  const [debts, setDebts] = useState<Debt[]>([]);
  const [selectedMonth, setSelectedMonth] = useState<string>("all");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);

    Promise.all([
      getTransactions(environment),
      getSavingsGoals(environment),
      getDebts(environment),
    ])
      .then(([txData, savingsData, debtData]) => {
        if (active) {
          setTransactions(txData);
          setSavings(savingsData);
          setDebts(debtData);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [environment]);

  const availableMonths = Array.from(
    new Set(transactions.map((t) => t.date.slice(0, 7)))
  ).sort((a, b) => b.localeCompare(a));

  const filteredTx =
    selectedMonth === "all"
      ? transactions
      : transactions.filter((t) => t.date.startsWith(selectedMonth));

  const totalIncome = filteredTx
    .filter((t) => t.type === "income")
    .reduce((sum, t) => sum + t.amount, 0);

  const totalExpenses = filteredTx
    .filter((t) => t.type === "expense")
    .reduce((sum, t) => sum + t.amount, 0);

  const netProfit = totalIncome - totalExpenses;
  const marginPct =
    totalIncome > 0 ? Math.round((netProfit / totalIncome) * 100) : 0;

  const personalNet = filteredTx
    .filter((t) => t.environment === "personal")
    .reduce(
      (sum, t) => sum + (t.type === "income" ? t.amount : t.type === "expense" ? -t.amount : 0),
      0
    );

  const businessNet = filteredTx
    .filter((t) => t.environment === "business")
    .reduce(
      (sum, t) => sum + (t.type === "income" ? t.amount : t.type === "expense" ? -t.amount : 0),
      0
    );

  // Group expenses by category
  const categoryTotals: Record<string, number> = {};
  filteredTx
    .filter((t) => t.type === "expense")
    .forEach((t) => {
      categoryTotals[t.category] = (categoryTotals[t.category] || 0) + t.amount;
    });

  const sortedCategories = Object.entries(categoryTotals).sort((a, b) => b[1] - a[1]);

  // Group cash flow by month (up to 6 most recent months)
  const monthlyMap: Record<string, { income: number; expense: number }> = {};
  transactions.forEach((t) => {
    const m = t.date.slice(0, 7);
    if (!monthlyMap[m]) {
      monthlyMap[m] = { income: 0, expense: 0 };
    }
    if (t.type === "income") monthlyMap[m].income += t.amount;
    if (t.type === "expense") monthlyMap[m].expense += t.amount;
  });

  const monthlySeries = Object.entries(monthlyMap)
    .sort((a, b) => a[0].localeCompare(b[0]))
    .slice(-6);

  const maxMonthlyVal = Math.max(
    1,
    ...monthlySeries.map(([, v]) => Math.max(v.income, v.expense))
  );

  const totalSavings = savings.reduce((sum, s) => sum + s.currentAmount, 0);
  const totalPayables = debts
    .filter((d) => d.kind !== "receivable")
    .reduce((sum, d) => sum + Math.max(0, d.totalAmount - d.paidAmount), 0);
  const totalReceivables = debts
    .filter((d) => d.kind === "receivable")
    .reduce((sum, d) => sum + Math.max(0, d.totalAmount - d.paidAmount), 0);

  function exportCsv() {
    const headers = ["Date", "Environment", "Type", "Category", "Description", "Amount"];
    const rows = filteredTx.map((t) => [
      t.date,
      t.environment,
      t.type,
      '"' + t.category.replace(/"/g, '""') + '"',
      '"' + t.description.replace(/"/g, '""') + '"',
      t.amount.toFixed(2),
    ]);
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "biztrack-report-" + environment + "-" + selectedMonth + ".csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900">Financial Reports</h1>
          <p className="mt-1 text-sm text-zinc-600">
            {environment === "business"
              ? "Business profit & loss, cash flow, and expense breakdown."
              : environment === "personal"
              ? "Personal cash flow, savings rate, and spending breakdown."
              : "Combined financial performance across personal and business."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm"
          >
            <option value="all">All Time</option>
            {availableMonths.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={exportCsv}
            disabled={filteredTx.length === 0}
            className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 disabled:opacity-50"
          >
            Export CSV
          </button>
        </div>
      </div>

      {loading ? (
        <p className="text-sm text-zinc-500">Loading financial reports...</p>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-zinc-200 bg-white p-5">
              <p className="text-xs font-medium uppercase text-zinc-500">
                {environment === "business" ? "Total Revenue" : "Total Income"}
              </p>
              <p className="mt-2 text-2xl font-bold text-emerald-600">
                {formatCurrency(totalIncome)}
              </p>
            </div>

            <div className="rounded-xl border border-zinc-200 bg-white p-5">
              <p className="text-xs font-medium uppercase text-zinc-500">
                {environment === "business" ? "Total Operating Cost" : "Total Spending"}
              </p>
              <p className="mt-2 text-2xl font-bold text-rose-600">
                {formatCurrency(totalExpenses)}
              </p>
            </div>

            <div className="rounded-xl border border-zinc-200 bg-white p-5">
              <p className="text-xs font-medium uppercase text-zinc-500">
                {environment === "business" ? "Net Profit / Loss" : "Net Cash Flow"}
              </p>
              <p
                className={
                  "mt-2 text-2xl font-bold " +
                  (netProfit >= 0 ? "text-zinc-900" : "text-rose-600")
                }
              >
                {formatCurrency(netProfit)}
              </p>
            </div>

            <div className="rounded-xl border border-zinc-200 bg-white p-5">
              <p className="text-xs font-medium uppercase text-zinc-500">
                {environment === "business" ? "Profit Margin" : "Savings Rate"}
              </p>
              <p className="mt-2 text-2xl font-bold text-blue-600">{marginPct}%</p>
            </div>
          </div>

          {environment === "combined" && (
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-zinc-200 bg-white p-5">
                <p className="text-xs font-medium uppercase text-zinc-500">
                  Personal Net Position
                </p>
                <p className="mt-1 text-xl font-bold text-zinc-900">
                  {formatCurrency(personalNet)}
                </p>
              </div>
              <div className="rounded-xl border border-zinc-200 bg-white p-5">
                <p className="text-xs font-medium uppercase text-zinc-500">
                  Business Net Profit
                </p>
                <p className="mt-1 text-xl font-bold text-zinc-900">
                  {formatCurrency(businessNet)}
                </p>
              </div>
            </div>
          )}

          <div className="grid gap-6 lg:grid-cols-2">
            <section className="rounded-xl border border-zinc-200 bg-white p-5">
              <h2 className="text-base font-semibold text-zinc-900">Monthly Cash Flow</h2>
              {monthlySeries.length === 0 ? (
                <p className="mt-4 text-sm text-zinc-500">
                  Add transactions to see your monthly cash flow chart.
                </p>
              ) : (
                <div className="mt-4 space-y-4">
                  {monthlySeries.map(([m, vals]) => {
                    const incWidth = Math.round((vals.income / maxMonthlyVal) * 100);
                    const expWidth = Math.round((vals.expense / maxMonthlyVal) * 100);
                    return (
                      <div key={m}>
                        <div className="flex justify-between text-xs font-medium text-zinc-600">
                          <span>{m}</span>
                          <span>
                            In: {formatCurrency(vals.income)} | Out:{" "}
                            {formatCurrency(vals.expense)}
                          </span>
                        </div>
                        <div className="mt-1.5 space-y-1">
                          <div className="h-2.5 w-full rounded-full bg-zinc-100">
                            <div
                              className="h-2.5 rounded-full bg-emerald-500"
                              style={{ width: incWidth + "%" }}
                            />
                          </div>
                          <div className="h-2.5 w-full rounded-full bg-zinc-100">
                            <div
                              className="h-2.5 rounded-full bg-rose-500"
                              style={{ width: expWidth + "%" }}
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            <section className="rounded-xl border border-zinc-200 bg-white p-5">
              <h2 className="text-base font-semibold text-zinc-900">
                Spending by Category
              </h2>
              {sortedCategories.length === 0 ? (
                <p className="mt-4 text-sm text-zinc-500">No expenses in this period.</p>
              ) : (
                <div className="mt-4 space-y-3">
                  {sortedCategories.map(([cat, amt]) => {
                    const pct =
                      totalExpenses > 0 ? Math.round((amt / totalExpenses) * 100) : 0;
                    return (
                      <div key={cat}>
                        <div className="flex justify-between text-sm">
                          <span className="font-medium text-zinc-800">{cat}</span>
                          <span className="text-zinc-600">
                            {formatCurrency(amt)} ({pct}%)
                          </span>
                        </div>
                        <div className="mt-1 h-2 w-full rounded-full bg-zinc-100">
                          <div
                            className="h-2 rounded-full bg-zinc-900"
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

          <section className="rounded-xl border border-zinc-200 bg-white p-5">
            <h2 className="text-base font-semibold text-zinc-900">Balance Snapshot</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              <div>
                <p className="text-xs uppercase text-zinc-500">Savings Reserves</p>
                <p className="mt-1 text-lg font-bold text-blue-600">
                  {formatCurrency(totalSavings)}
                </p>
              </div>
              <div>
                <p className="text-xs uppercase text-zinc-500">Receivables (Owed to You)</p>
                <p className="mt-1 text-lg font-bold text-emerald-600">
                  {formatCurrency(totalReceivables)}
                </p>
              </div>
              <div>
                <p className="text-xs uppercase text-zinc-500">Payables & Loans (You Owe)</p>
                <p className="mt-1 text-lg font-bold text-amber-600">
                  {formatCurrency(totalPayables)}
                </p>
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
