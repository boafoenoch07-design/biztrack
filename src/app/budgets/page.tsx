"use client";

import { useCallback, useEffect, useState } from "react";
import { useEnvironment } from "@/components/layout/EnvironmentContext";
import { formatCurrency } from "@/lib/format";
import { BudgetRow, createBudget, deleteBudget, getBudgets } from "@/services/budgets";
import { getTransactions } from "@/services/transactions";
import { RecordEnvironment, Transaction } from "@/types/finance";

const categoryPresets: Record<RecordEnvironment, string[]> = {
  personal: ["Groceries", "Utilities", "Transport", "Rent", "Health", "Entertainment"],
  business: ["Stock", "Operations", "Rent", "Marketing", "Utilities", "Equipment"],
};

export default function BudgetsPage() {
  const { environment } = useEnvironment();
  

  const [month, setMonth] = useState(""); useEffect(() => { setMonth(new Date().toISOString().slice(0, 7)); }, []);
  const [budgets, setBudgets] = useState<BudgetRow[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [formEnv, setFormEnv] = useState<RecordEnvironment>(
    environment === "business" ? "business" : "personal"
  );
  const [category, setCategory] = useState("");
  const [limitAmount, setLimitAmount] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (environment === "personal" || environment === "business") {
      setFormEnv(environment);
    }
  }, [environment]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [budgetData, txData] = await Promise.all([
        getBudgets(environment, month),
        getTransactions(environment),
      ]);
      setBudgets(budgetData);
      setTransactions(txData);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load budgets.");
    } finally {
      setLoading(false);
    }
  }, [environment, month]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    const numericLimit = parseFloat(limitAmount);
    if (isNaN(numericLimit) || numericLimit <= 0) {
      setError("Enter a valid monthly limit greater than 0.");
      return;
    }

    setSubmitting(true);
    setError("");
    try {
      await createBudget({
        environment: formEnv,
        category,
        limitAmount: numericLimit,
        month,
      });
      setCategory("");
      setLimitAmount("");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save budget.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id: string) {
    await deleteBudget(id);
    setBudgets((prev) => prev.filter((b) => b.id !== id));
  }

  function getSpentForBudget(b: BudgetRow): number {
    return transactions
      .filter(
        (tx) =>
          tx.environment === b.environment &&
          tx.type === "expense" &&
          tx.category.toLowerCase() === b.category.toLowerCase() &&
          tx.date.startsWith(b.month)
      )
      .reduce((sum, tx) => sum + tx.amount, 0);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900">Budgets</h1>
          <p className="mt-1 text-sm text-zinc-600">
            Monthly spending limits synced with your real transactions.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label className="text-sm font-medium text-zinc-600">Month:</label>
          <input
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-sm"
          />
        </div>
      </div>

      <form
        onSubmit={handleAdd}
        className="rounded-xl border border-zinc-200 bg-white p-5 shadow-xs"
      >
        <h2 className="text-base font-semibold text-zinc-900">Set Monthly Budget</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-medium text-zinc-600">Environment</label>
            <select
              value={formEnv}
              onChange={(e) => setFormEnv(e.target.value as RecordEnvironment)}
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
            >
              <option value="personal">Personal</option>
              <option value="business">Business</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-600">Category</label>
            <input
              type="text"
              required
              list="budget-presets"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="e.g. Groceries, Stock"
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
            />
            <datalist id="budget-presets">
              {categoryPresets[formEnv].map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-600">
              {"Monthly Limit (GH\u20B5)"}
            </label>
            <input
              type="number"
              step="0.01"
              min="1"
              required
              value={limitAmount}
              onChange={(e) => setLimitAmount(e.target.value)}
              placeholder="0.00"
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        {error && <p className="mt-3 text-sm text-rose-600">{error}</p>}

        <div className="mt-4 flex justify-end">
          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 disabled:opacity-50"
          >
            {submitting ? "Saving..." : "Save Budget"}
          </button>
        </div>
      </form>

      {loading ? (
        <p className="text-sm text-zinc-500">Loading budgets...</p>
      ) : budgets.length === 0 ? (
        <div className="rounded-xl border border-zinc-200 bg-white p-6 text-center text-sm text-zinc-500">
          No budgets set for {month}. Add one above!
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {budgets.map((b) => {
            const spent = getSpentForBudget(b);
            const rawPct = b.limitAmount > 0 ? Math.round((spent / b.limitAmount) * 100) : 0;
            const barWidth = Math.min(100, rawPct);
            const isOver = spent > b.limitAmount;
            const isWarning = !isOver && rawPct >= 80;

            return (
              <div
                key={b.id}
                className="rounded-xl border border-zinc-200 bg-white p-5 shadow-xs"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-semibold text-zinc-900">{b.category}</h3>
                      {environment === "combined" && (
                        <span className="rounded bg-zinc-100 px-1.5 py-0.5 text-xs capitalize text-zinc-600">
                          {b.environment}
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-zinc-500">
                      {formatCurrency(spent)} spent of {formatCurrency(b.limitAmount)}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleDelete(b.id)}
                    className="text-xs font-medium text-rose-600 hover:underline"
                  >
                    Delete
                  </button>
                </div>

                <div className="mt-3 h-2.5 w-full rounded-full bg-zinc-100">
                  <div
                    className={
                      "h-2.5 rounded-full transition-all " +
                      (isOver ? "bg-rose-600" : isWarning ? "bg-amber-500" : "bg-zinc-900")
                    }
                    style={{ width: barWidth + "%" }}
                  />
                </div>

                <div className="mt-2 flex justify-between text-xs">
                  <span className={isOver ? "font-semibold text-rose-600" : "text-zinc-500"}>
                    {rawPct}% used
                  </span>
                  <span className={isOver ? "font-semibold text-rose-600" : "text-zinc-600"}>
                    {isOver
                      ? "Over by " + formatCurrency(spent - b.limitAmount)
                      : formatCurrency(b.limitAmount - spent) + " remaining"}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

