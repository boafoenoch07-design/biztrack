"use client";

import { useEffect, useState } from "react";
import { useEnvironment } from "@/components/layout/EnvironmentContext";
import { calculateTotals, roundMoney } from "@/lib/finance";
import { formatCurrency } from "@/lib/format";
import { getDebts } from "@/services/debts";
import { getSavingsGoals } from "@/services/savings";
import { getTransactions } from "@/services/transactions";
import {
  Debt,
  PAYMENT_METHOD_LABELS,
  PaymentMethod,
  SavingsGoal,
  Transaction,
} from "@/types/finance";

const CHANNEL_ORDER: PaymentMethod[] = [
  "mtn_momo",
  "telecel_cash",
  "at_money",
  "bank",
  "cash",
];

export default function ReportsPage() {
  const { environment, settings } = useEnvironment();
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

  const totals = calculateTotals(filteredTx, savings, debts);
  const totalIncome = totals.income;
  const totalExpenses = totals.expenses;
  const netProfit = totals.netBalance;
  const marginPct =
    totalIncome > 0 ? Math.round((netProfit / totalIncome) * 100) : 0;

  const personalNet = roundMoney(
    filteredTx
      .filter((t) => t.environment === "personal")
      .reduce(
        (sum, t) => sum + (t.type === "income" ? t.amount : t.type === "expense" ? -t.amount : 0),
        0
      )
  );

  const businessNet = roundMoney(
    filteredTx
      .filter((t) => t.environment === "business")
      .reduce(
        (sum, t) => sum + (t.type === "income" ? t.amount : t.type === "expense" ? -t.amount : 0),
        0
      )
  );

  const categoryTotals: Record<string, number> = {};
  filteredTx
    .filter((t) => t.type === "expense")
    .forEach((t) => {
      categoryTotals[t.category] = roundMoney((categoryTotals[t.category] || 0) + t.amount);
    });
  const sortedCategories = Object.entries(categoryTotals).sort((a, b) => b[1] - a[1]);

  // Payment channel breakdown
  const channelSummary = CHANNEL_ORDER.map((ch) => {
    const chTx = filteredTx.filter((t) => (t.paymentMethod ?? "cash") === ch);
    const inflow = roundMoney(
      chTx.filter((t) => t.type === "income").reduce((s, t) => s + t.amount, 0)
    );
    const outflow = roundMoney(
      chTx.filter((t) => t.type === "expense").reduce((s, t) => s + t.amount, 0)
    );
    return {
      channel: ch,
      label: PAYMENT_METHOD_LABELS[ch],
      count: chTx.length,
      inflow,
      outflow,
      net: roundMoney(inflow - outflow),
    };
  });

  // Bank-level breakdown
  const bankMap: Record<string, { inflow: number; outflow: number; count: number }> = {};
  filteredTx
    .filter((t) => t.paymentMethod === "bank")
    .forEach((t) => {
      const name = t.bankName || "Unspecified Bank";
      if (!bankMap[name]) bankMap[name] = { inflow: 0, outflow: 0, count: 0 };
      bankMap[name].count += 1;
      if (t.type === "income") bankMap[name].inflow = roundMoney(bankMap[name].inflow + t.amount);
      if (t.type === "expense") bankMap[name].outflow = roundMoney(bankMap[name].outflow + t.amount);
    });
  const bankEntries = Object.entries(bankMap).sort((a, b) => b[1].count - a[1].count);

  const monthlyMap: Record<string, { income: number; expense: number }> = {};
  transactions.forEach((t) => {
    const m = t.date.slice(0, 7);
    if (!monthlyMap[m]) monthlyMap[m] = { income: 0, expense: 0 };
    if (t.type === "income") monthlyMap[m].income = roundMoney(monthlyMap[m].income + t.amount);
    if (t.type === "expense") monthlyMap[m].expense = roundMoney(monthlyMap[m].expense + t.amount);
  });

  const monthlySeries = Object.entries(monthlyMap)
    .sort((a, b) => a[0].localeCompare(b[0]))
    .slice(-6);

  const maxMonthlyVal = Math.max(
    1,
    ...monthlySeries.map(([, v]) => Math.max(v.income, v.expense))
  );

  function exportCsv() {
    const headers = [
      "Date",
      "Environment",
      "Type",
      "Channel",
      "Bank",
      "Category",
      "Description",
      "Amount",
    ];
    const rows = filteredTx.map((t) => [
      t.date,
      t.environment,
      t.type,
      PAYMENT_METHOD_LABELS[t.paymentMethod ?? "cash"],
      '"' + (t.bankName || "").replace(/"/g, '""') + '"',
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

  const reportTitle =
    environment === "business" && settings.businessName
      ? settings.businessName + " â€” Financial Report"
      : "Financial Reports";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900">{reportTitle}</h1>
          <p className="mt-1 text-sm text-zinc-600">
            {environment === "business"
              ? "Business profit & loss, MoMo/Bank channels, and expense breakdown."
              : environment === "personal"
              ? "Personal cash flow, MoMo/Bank channels, and spending breakdown."
              : "Combined financial performance across personal and business."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="h-10 rounded-xl border border-zinc-300 bg-white px-3 text-sm"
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
            onClick={() => window.print()}
            className="h-10 rounded-xl border border-zinc-300 bg-white px-3.5 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
          >
            Print / PDF
          </button>

          <button
            type="button"
            onClick={exportCsv}
            disabled={filteredTx.length === 0}
            className="h-10 rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            Export CSV
          </button>
        </div>
      </div>

      {loading ? (
        <div className="space-y-3 rounded-2xl border border-zinc-200 bg-white p-5">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-14 animate-pulse rounded-xl bg-zinc-100" />
          ))}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            <div className="rounded-2xl border border-zinc-200 bg-white p-4 sm:p-5">
              <p className="text-xs font-medium uppercase text-zinc-500">
                {environment === "business" ? "Total Revenue" : "Total Income"}
              </p>
              <p className="mt-2 text-lg font-bold text-emerald-600 sm:text-2xl">
                {formatCurrency(totalIncome)}
              </p>
            </div>

            <div className="rounded-2xl border border-zinc-200 bg-white p-4 sm:p-5">
              <p className="text-xs font-medium uppercase text-zinc-500">
                {environment === "business" ? "Operating Cost" : "Total Spending"}
              </p>
              <p className="mt-2 text-lg font-bold text-rose-600 sm:text-2xl">
                {formatCurrency(totalExpenses)}
              </p>
            </div>

            <div className="rounded-2xl border border-zinc-200 bg-white p-4 sm:p-5">
              <p className="text-xs font-medium uppercase text-zinc-500">
                {environment === "business" ? "Net Profit / Loss" : "Net Cash Flow"}
              </p>
              <p
                className={
                  "mt-2 text-lg font-bold sm:text-2xl " +
                  (netProfit >= 0 ? "text-zinc-900" : "text-rose-600")
                }
              >
                {formatCurrency(netProfit)}
              </p>
            </div>

            <div className="rounded-2xl border border-zinc-200 bg-white p-4 sm:p-5">
              <p className="text-xs font-medium uppercase text-zinc-500">
                {environment === "business" ? "Profit Margin" : "Savings Rate"}
              </p>
              <p className="mt-2 text-lg font-bold text-blue-600 sm:text-2xl">
                {marginPct}%
              </p>
            </div>
          </div>

          {environment === "combined" && (
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-zinc-200 bg-white p-5">
                <p className="text-xs font-medium uppercase text-zinc-500">
                  Personal Net Position
                </p>
                <p className="mt-1 text-xl font-bold text-zinc-900">
                  {formatCurrency(personalNet)}
                </p>
              </div>
              <div className="rounded-2xl border border-zinc-200 bg-white p-5">
                <p className="text-xs font-medium uppercase text-zinc-500">
                  Business Net Profit
                </p>
                <p className="mt-1 text-xl font-bold text-zinc-900">
                  {formatCurrency(businessNet)}
                </p>
              </div>
            </div>
          )}

          {/* Payment Channel Breakdown (MoMo, Telecel, AT, Bank, Cash) */}
          <section className="rounded-2xl border border-zinc-200 bg-white p-5">
            <h2 className="text-base font-semibold text-zinc-900">
              Payment Channel Breakdown
            </h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              {channelSummary.map((c) => (
                <div key={c.channel} className="rounded-xl border border-zinc-200 p-3.5">
                  <p className="text-xs font-semibold uppercase text-zinc-500">
                    {c.label}
                  </p>
                  <p className="mt-1.5 text-base font-bold text-zinc-900">
                    {formatCurrency(c.net)}
                  </p>
                  <p className="mt-1 text-xs text-zinc-500">
                    In: {formatCurrency(c.inflow)} Â· Out: {formatCurrency(c.outflow)}
                  </p>
                </div>
              ))}
            </div>

            {bankEntries.length > 0 && (
              <div className="mt-5 border-t border-zinc-100 pt-4">
                <p className="text-xs font-semibold uppercase text-zinc-500">
                  By Ghana Bank
                </p>
                <div className="mt-2.5 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                  {bankEntries.map(([bank, stats]) => (
                    <div
                      key={bank}
                      className="flex items-center justify-between rounded-xl border border-zinc-200 px-3.5 py-2.5 text-sm"
                    >
                      <span className="font-medium text-zinc-800">{bank}</span>
                      <span className="text-xs text-zinc-500">
                        In {formatCurrency(stats.inflow)} / Out {formatCurrency(stats.outflow)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>

          <div className="grid gap-6 lg:grid-cols-2">
            <section className="rounded-2xl border border-zinc-200 bg-white p-5">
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

            <section className="rounded-2xl border border-zinc-200 bg-white p-5">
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
                            className="h-2 rounded-full bg-emerald-500"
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

          <section className="rounded-2xl border border-zinc-200 bg-white p-5">
            <h2 className="text-base font-semibold text-zinc-900">Balance Snapshot</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              <div>
                <p className="text-xs uppercase text-zinc-500">Savings Reserves</p>
                <p className="mt-1 text-lg font-bold text-blue-600">
                  {formatCurrency(totals.savings)}
                </p>
              </div>
              <div>
                <p className="text-xs uppercase text-zinc-500">Receivables (Owed to You)</p>
                <p className="mt-1 text-lg font-bold text-emerald-600">
                  {formatCurrency(totals.receivables)}
                </p>
              </div>
              <div>
                <p className="text-xs uppercase text-zinc-500">Payables &amp; Loans (You Owe)</p>
                <p className="mt-1 text-lg font-bold text-amber-600">
                  {formatCurrency(totals.debtOwed)}
                </p>
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
