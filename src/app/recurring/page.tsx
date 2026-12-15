"use client";

import { useCallback, useEffect, useState } from "react";
import { useEnvironment } from "@/components/layout/EnvironmentContext";
import { formatCurrency } from "@/lib/format";
import {
  createRecurringRule,
  deleteRecurringRule,
  getRecurringRules,
  processDueRecurring,
  toggleRecurringRule,
} from "@/services/recurring";
import {
  PAYMENT_METHOD_LABELS,
  PaymentMethod,
  RecordEnvironment,
  RecurrenceFrequency,
  RecurringRule,
  TransactionType,
} from "@/types/finance";

export default function RecurringPage() {
  const { environment, activeBusinessId } = useEnvironment();
  const [rules, setRules] = useState<RecurringRule[]>([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState("");
  const [sheetOpen, setSheetOpen] = useState(false);

  const [ruleEnv, setRuleEnv] = useState<RecordEnvironment>("personal");
  const [type, setType] = useState<TransactionType>("expense");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("mtn_momo");
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [frequency, setFrequency] = useState<RecurrenceFrequency>("monthly");
  const [nextRunDate, setNextRunDate] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setNextRunDate(new Date().toISOString().split("T")[0]);
  }, []);

  useEffect(() => {
    if (environment === "personal" || environment === "business") {
      setRuleEnv(environment);
    }
  }, [environment]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await getRecurringRules(environment, activeBusinessId);
      setRules(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load recurring rules.");
    } finally {
      setLoading(false);
    }
  }, [environment, activeBusinessId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      await createRecurringRule({
        environment: ruleEnv,
        businessId: ruleEnv === "business" ? activeBusinessId : undefined,
        type,
        paymentMethod,
        category: category || "Bills",
        description,
        amount: Number(amount),
        frequency,
        nextRunDate,
      });
      setCategory("");
      setDescription("");
      setAmount("");
      setSheetOpen(false);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save rule.");
    } finally {
      setSaving(false);
    }
  }

  async function handleProcessDue() {
    setProcessing(true);
    setError("");
    try {
      const today = new Date().toISOString().split("T")[0];
      await processDueRecurring(rules, today);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to process due items.");
    } finally {
      setProcessing(false);
    }
  }

  const today = new Date().toISOString().split("T")[0];
  const dueCount = rules.filter((r) => r.active && r.nextRunDate <= today).length;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900">Recurring</h1>
          <p className="mt-0.5 text-sm text-zinc-600">Automated rent, salary & bills.</p>
        </div>
        <div className="flex items-center gap-2">
          {dueCount > 0 && (
            <button
              type="button"
              disabled={processing}
              onClick={handleProcessDue}
              className="rounded-xl bg-amber-500 px-3 py-2 text-xs font-semibold text-white hover:bg-amber-600 disabled:opacity-50"
            >
              {processing ? "Running..." : `Run Due (${dueCount})`}
            </button>
          )}
          <button
            type="button"
            onClick={() => setSheetOpen(true)}
            className="rounded-xl bg-emerald-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-emerald-700 active:scale-95"
          >
            + Add
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-16 animate-pulse rounded-2xl bg-zinc-100" />
          ))}
        </div>
      ) : rules.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-200 bg-white p-8 text-center text-sm text-zinc-500">
          No recurring rules yet. Tap &ldquo;+ Add&rdquo; to automate a regular bill or income.
        </div>
      ) : (
        <div className="space-y-3">
          {rules.map((r) => (
            <div
              key={r.id}
              className="flex items-center justify-between gap-3 rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-zinc-900">{r.description}</p>
                <p className="mt-0.5 text-xs text-zinc-500 capitalize">
                  {r.frequency} Â· Next: {r.nextRunDate} Â· {r.category}
                </p>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1.5">
                <span className={`text-sm font-bold ${r.type === "income" ? "text-emerald-600" : "text-rose-600"}`}>
                  {formatCurrency(r.amount)}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      await toggleRecurringRule(r.id, !r.active);
                      await loadData();
                    }}
                    className="text-xs font-semibold text-zinc-600 hover:text-zinc-900"
                  >
                    {r.active ? "Pause" : "Resume"}
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await deleteRecurringRule(r.id);
                      setRules((prev) => prev.filter((x) => x.id !== r.id));
                    }}
                    className="text-xs font-medium text-rose-600"
                  >
                    Del
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {sheetOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 backdrop-blur-[1px] sm:items-center sm:p-4">
          <button
            type="button"
            aria-label="Close"
            onClick={() => setSheetOpen(false)}
            className="absolute inset-0"
          />
          <form
            onSubmit={handleCreate}
            className="relative max-h-[90vh] w-full overflow-y-auto rounded-t-3xl border border-zinc-200 bg-white p-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-2xl sm:max-w-md sm:rounded-2xl sm:pb-5"
          >
            <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-zinc-300 sm:hidden" />
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-zinc-900">New Recurring Rule</h2>
              <button type="button" onClick={() => setSheetOpen(false)} className="text-xs font-semibold text-zinc-500">
                Cancel
              </button>
            </div>
            <div className="mt-4 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={ruleEnv}
                  onChange={(e) => setRuleEnv(e.target.value as RecordEnvironment)}
                  className="h-10 w-full rounded-xl border border-zinc-300 px-3 text-sm"
                >
                  <option value="personal">Personal</option>
                  <option value="business">Business</option>
                </select>
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value as TransactionType)}
                  className="h-10 w-full rounded-xl border border-zinc-300 px-3 text-sm"
                >
                  <option value="expense">Expense</option>
                  <option value="income">Income</option>
                </select>
              </div>
              <input
                type="text"
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Description (e.g. Shop Rent)"
                className="h-10 w-full rounded-xl border border-zinc-300 px-3 text-sm"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  placeholder="Category"
                  className="h-10 w-full rounded-xl border border-zinc-300 px-3 text-sm"
                />
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="Amount"
                  className="h-10 w-full rounded-xl border border-zinc-300 px-3 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={frequency}
                  onChange={(e) => setFrequency(e.target.value as RecurrenceFrequency)}
                  className="h-10 w-full rounded-xl border border-zinc-300 px-3 text-sm"
                >
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                  <option value="yearly">Yearly</option>
                </select>
                <input
                  type="date"
                  required
                  value={nextRunDate}
                  onChange={(e) => setNextRunDate(e.target.value)}
                  className="h-10 w-full min-w-0 max-w-full rounded-xl border border-zinc-300 px-2.5 text-sm"
                />
              </div>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                className="h-10 w-full rounded-xl border border-zinc-300 px-3 text-sm"
              >
                {Object.entries(PAYMENT_METHOD_LABELS).map(([val, label]) => (
                  <option key={val} value={val}>
                    {label}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                disabled={saving}
                className="w-full rounded-xl bg-emerald-600 py-3 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                {saving ? "Saving..." : "Save Rule"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
