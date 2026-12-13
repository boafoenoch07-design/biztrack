"use client";

import { useCallback, useEffect, useState } from "react";
import { useEnvironment } from "@/components/layout/EnvironmentContext";
import { formatCurrency } from "@/lib/format";
import {
  createSavingsGoal,
  deleteSavingsGoal,
  getSavingsGoals,
  updateSavingsAmount,
} from "@/services/savings";
import { RecordEnvironment, SavingsGoal } from "@/types/finance";

export default function SavingsPage() {
  const { environment } = useEnvironment();
  const [goals, setGoals] = useState<SavingsGoal[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [formEnv, setFormEnv] = useState<RecordEnvironment>(
    environment === "business" ? "business" : "personal"
  );
  const [name, setName] = useState("");
  const [targetAmount, setTargetAmount] = useState("");
  const [currentAmount, setCurrentAmount] = useState("");
  const [deadline, setDeadline] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [adjustAmounts, setAdjustAmounts] = useState<Record<string, string>>({});

  useEffect(() => {
    if (environment === "personal" || environment === "business") {
      setFormEnv(environment);
    }
  }, [environment]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await getSavingsGoals(environment);
      setGoals(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load savings goals.");
    } finally {
      setLoading(false);
    }
  }, [environment]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const target = parseFloat(targetAmount);
    const starting = currentAmount ? parseFloat(currentAmount) : 0;

    if (isNaN(target) || target <= 0) {
      setError("Target amount must be greater than 0.");
      return;
    }
    if (isNaN(starting) || starting < 0) {
      setError("Starting amount cannot be negative.");
      return;
    }

    setSubmitting(true);
    setError("");
    try {
      await createSavingsGoal({
        environment: formEnv,
        name,
        targetAmount: target,
        currentAmount: starting,
        deadline: deadline || undefined,
      });
      setName("");
      setTargetAmount("");
      setCurrentAmount("");
      setDeadline("");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create savings goal.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleAdjust(goal: SavingsGoal, direction: 1 | -1) {
    const raw = adjustAmounts[goal.id] || "";
    const delta = parseFloat(raw);
    if (isNaN(delta) || delta <= 0) {
      setError("Enter a valid amount greater than 0.");
      return;
    }
    if (direction === -1 && delta > goal.currentAmount) {
      setError("Withdrawal cannot exceed the current saved balance.");
      return;
    }

    setError("");
    const nextAmount = goal.currentAmount + direction * delta;
    await updateSavingsAmount(goal.id, nextAmount);
    setGoals((prev) =>
      prev.map((g) => (g.id === goal.id ? { ...g, currentAmount: nextAmount } : g))
    );
    setAdjustAmounts((prev) => ({ ...prev, [goal.id]: "" }));
  }

  async function handleDelete(id: string) {
    await deleteSavingsGoal(id);
    setGoals((prev) => prev.filter((g) => g.id !== id));
  }

  const totalSaved = goals.reduce((sum, g) => sum + g.currentAmount, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900">Savings</h1>
          <p className="mt-1 text-sm text-zinc-600">
            Track savings goals, deposits, and withdrawals.
          </p>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-white px-4 py-2 text-right">
          <p className="text-xs uppercase text-zinc-500">Total Saved</p>
          <p className="text-lg font-bold text-blue-600">{formatCurrency(totalSaved)}</p>
        </div>
      </div>

      <form
        onSubmit={handleCreate}
        className="rounded-xl border border-zinc-200 bg-white p-5 shadow-xs"
      >
        <h2 className="text-base font-semibold text-zinc-900">Create Savings Goal</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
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
            <label className="block text-xs font-medium text-zinc-600">Goal Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Emergency Fund"
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-600">
              {"Target (GH\u20B5)"}
            </label>
            <input
              type="number"
              step="0.01"
              min="1"
              required
              value={targetAmount}
              onChange={(e) => setTargetAmount(e.target.value)}
              placeholder="0.00"
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-600">
              {"Starting (GH\u20B5)"}
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={currentAmount}
              onChange={(e) => setCurrentAmount(e.target.value)}
              placeholder="0.00"
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-600">
              Target Date (Optional)
            </label>
            <input
              type="date"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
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
            {submitting ? "Creating..." : "Create Goal"}
          </button>
        </div>
      </form>

      {loading ? (
        <p className="text-sm text-zinc-500">Loading savings goals...</p>
      ) : goals.length === 0 ? (
        <div className="rounded-xl border border-zinc-200 bg-white p-6 text-center text-sm text-zinc-500">
          No savings goals yet. Create your first one above!
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {goals.map((goal) => {
            const pct =
              goal.targetAmount > 0
                ? Math.min(100, Math.round((goal.currentAmount / goal.targetAmount) * 100))
                : 0;
            const reached = goal.currentAmount >= goal.targetAmount;

            return (
              <div
                key={goal.id}
                className="rounded-xl border border-zinc-200 bg-white p-5 shadow-xs"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-semibold text-zinc-900">{goal.name}</h3>
                      {environment === "combined" && (
                        <span className="rounded bg-zinc-100 px-1.5 py-0.5 text-xs capitalize text-zinc-600">
                          {goal.environment}
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-zinc-500">
                      {formatCurrency(goal.currentAmount)} of {formatCurrency(goal.targetAmount)}
                      {goal.deadline ? " - Due " + goal.deadline : ""}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleDelete(goal.id)}
                    className="text-xs font-medium text-rose-600 hover:underline"
                  >
                    Delete
                  </button>
                </div>

                <div className="mt-3 h-2.5 w-full rounded-full bg-zinc-100">
                  <div
                    className={
                      "h-2.5 rounded-full transition-all " +
                      (reached ? "bg-emerald-600" : "bg-blue-600")
                    }
                    style={{ width: pct + "%" }}
                  />
                </div>

                <div className="mt-2 flex justify-between text-xs text-zinc-500">
                  <span>{pct}% complete</span>
                  <span>
                    {reached
                      ? "Goal reached!"
                      : formatCurrency(goal.targetAmount - goal.currentAmount) + " to go"}
                  </span>
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={adjustAmounts[goal.id] || ""}
                    onChange={(e) =>
                      setAdjustAmounts((prev) => ({ ...prev, [goal.id]: e.target.value }))
                    }
                    placeholder="Amount"
                    className="w-32 rounded-lg border border-zinc-300 px-3 py-1.5 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => handleAdjust(goal, 1)}
                    className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-700"
                  >
                    + Deposit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAdjust(goal, -1)}
                    className="rounded-lg border border-zinc-300 px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-100"
                  >
                    - Withdraw
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
