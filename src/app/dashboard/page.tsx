"use client";

import { useEffect, useState } from "react";
import SummaryCards from "@/components/dashboard/SummaryCards";
import { useEnvironment } from "@/components/layout/EnvironmentContext";
import { formatCurrency } from "@/lib/format";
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
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const currentMonth = new Date().toISOString().slice(0, 7);
    setLoading(true);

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

  const headingMap = {
    personal: "Personal Finance Overview",
    business: "Business Finance Overview",
    combined: "Combined Financial Overview",
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-zinc-900">{headingMap[environment]}</h1>
        <p className="mt-1 text-sm text-zinc-600">
          {environment === "combined"
            ? "Aggregated view across your separate personal and business records."
            : "Viewing isolated " + environment + " financial records."}
        </p>
      </div>

      <SummaryCards
        environment={environment}
        income={totalIncome}
        expenses={totalExpenses}
        savings={totalSavings}
        debtOwed={totalDebtOwed}
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-zinc-200 bg-white p-5">
          <h2 className="text-base font-semibold text-zinc-900">Recent Transactions</h2>
          {loading ? (
            <p className="mt-4 text-sm text-zinc-500">Loading...</p>
          ) : transactions.length === 0 ? (
            <p className="mt-4 text-sm text-zinc-500">
              No transactions yet. Add your first one on the Transactions page!
            </p>
          ) : (
            <div className="mt-4 divide-y divide-zinc-100">
              {transactions.slice(0, 5).map((tx) => (
                <div key={tx.id} className="flex items-center justify-between py-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium text-zinc-900">{tx.description}</p>
                      {environment === "combined" && (
                        <span className="rounded bg-zinc-100 px-1.5 py-0.5 text-xs capitalize text-zinc-600">
                          {tx.environment}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-zinc-500">
                      {tx.category} - {tx.date}
                    </p>
                  </div>
                  <span
                    className={
                      "text-sm font-semibold " +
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

        <section className="rounded-xl border border-zinc-200 bg-white p-5">
          <h2 className="text-base font-semibold text-zinc-900">Monthly Budgets</h2>
          {loading ? (
            <p className="mt-4 text-sm text-zinc-500">Loading...</p>
          ) : budgets.length === 0 ? (
            <p className="mt-4 text-sm text-zinc-500">
              No budgets set for this month. Create one on the Budgets page!
            </p>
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
                    <div className="flex justify-between text-sm">
                      <span className="font-medium text-zinc-800">{b.category}</span>
                      <span className={isOver ? "font-semibold text-rose-600" : "text-zinc-500"}>
                        {formatCurrency(spent)} / {formatCurrency(b.limitAmount)}
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 w-full rounded-full bg-zinc-100">
                      <div
                        className={"h-2 rounded-full " + (isOver ? "bg-rose-600" : "bg-zinc-900")}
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
