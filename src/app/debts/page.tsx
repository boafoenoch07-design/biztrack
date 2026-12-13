"use client";

import { useCallback, useEffect, useState } from "react";
import { useEnvironment } from "@/components/layout/EnvironmentContext";
import { formatCurrency } from "@/lib/format";
import { createDebt, deleteDebt, getDebts, updateDebtPaidAmount } from "@/services/debts";
import { Debt, RecordEnvironment } from "@/types/finance";

export default function DebtsPage() {
  const { environment } = useEnvironment();
  const [debts, setDebts] = useState<Debt[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [formEnv, setFormEnv] = useState<RecordEnvironment>(
    environment === "business" ? "business" : "personal"
  );
  const [kind, setKind] = useState<"receivable" | "payable" | "loan">("loan");
  const [counterparty, setCounterparty] = useState("");
  const [totalAmount, setTotalAmount] = useState("");
  const [paidAmount, setPaidAmount] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [paymentInputs, setPaymentInputs] = useState<Record<string, string>>({});

  useEffect(() => {
    if (environment === "personal" || environment === "business") {
      setFormEnv(environment);
    }
  }, [environment]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await getDebts(environment);
      setDebts(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load debts.");
    } finally {
      setLoading(false);
    }
  }, [environment]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const total = parseFloat(totalAmount);
    const paid = paidAmount ? parseFloat(paidAmount) : 0;

    if (isNaN(total) || total <= 0) {
      setError("Total amount must be greater than 0.");
      return;
    }
    if (isNaN(paid) || paid < 0 || paid > total) {
      setError("Paid amount must be between 0 and the total amount.");
      return;
    }

    setSubmitting(true);
    setError("");
    try {
      await createDebt({
        environment: formEnv,
        kind,
        counterparty,
        totalAmount: total,
        paidAmount: paid,
        dueDate: dueDate || undefined,
      });
      setCounterparty("");
      setTotalAmount("");
      setPaidAmount("");
      setDueDate("");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save debt record.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handlePayment(debt: Debt, amountOverride?: number) {
    const raw = paymentInputs[debt.id] || "";
    const payment = amountOverride !== undefined ? amountOverride : parseFloat(raw);
    if (isNaN(payment) || payment <= 0) {
      setError("Enter a valid payment greater than 0.");
      return;
    }

    const nextPaid = Math.min(debt.totalAmount, debt.paidAmount + payment);
    setError("");
    await updateDebtPaidAmount(debt.id, nextPaid);
    setDebts((prev) =>
      prev.map((d) => (d.id === debt.id ? { ...d, paidAmount: nextPaid } : d))
    );
    setPaymentInputs((prev) => ({ ...prev, [debt.id]: "" }));
  }

  async function handleDelete(id: string) {
    await deleteDebt(id);
    setDebts((prev) => prev.filter((d) => d.id !== id));
  }

  const totalOwed = debts
    .filter((d) => d.kind !== "receivable")
    .reduce((sum, d) => sum + Math.max(0, d.totalAmount - d.paidAmount), 0);

  const totalReceivable = debts
    .filter((d) => d.kind === "receivable")
    .reduce((sum, d) => sum + Math.max(0, d.totalAmount - d.paidAmount), 0);

  const kindLabel: Record<Debt["kind"], string> = {
    loan: "Loan",
    payable: "Payable (You Owe)",
    receivable: "Receivable (Owed to You)",
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900">Debts & Credit</h1>
          <p className="mt-1 text-sm text-zinc-600">
            Track loans, customer receivables, supplier credit, and repayments.
          </p>
        </div>

        <div className="flex gap-3">
          <div className="rounded-xl border border-zinc-200 bg-white px-4 py-2 text-right">
            <p className="text-xs uppercase text-zinc-500">You Owe</p>
            <p className="text-lg font-bold text-amber-600">{formatCurrency(totalOwed)}</p>
          </div>
          <div className="rounded-xl border border-zinc-200 bg-white px-4 py-2 text-right">
            <p className="text-xs uppercase text-zinc-500">Owed to You</p>
            <p className="text-lg font-bold text-emerald-600">
              {formatCurrency(totalReceivable)}
            </p>
          </div>
        </div>
      </div>

      <form
        onSubmit={handleCreate}
        className="rounded-xl border border-zinc-200 bg-white p-5 shadow-xs"
      >
        <h2 className="text-base font-semibold text-zinc-900">Add Debt / Credit Record</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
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
            <label className="block text-xs font-medium text-zinc-600">Type</label>
            <select
              value={kind}
              onChange={(e) =>
                setKind(e.target.value as "receivable" | "payable" | "loan")
              }
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
            >
              <option value="loan">Loan</option>
              <option value="payable">Supplier Payable (You Owe)</option>
              <option value="receivable">Customer Receivable (Owed to You)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-600">
              Person / Supplier / Customer
            </label>
            <input
              type="text"
              required
              value={counterparty}
              onChange={(e) => setCounterparty(e.target.value)}
              placeholder="e.g. Wholesale Supplier"
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-600">
              {"Total Amount (GH\u20B5)"}
            </label>
            <input
              type="number"
              step="0.01"
              min="1"
              required
              value={totalAmount}
              onChange={(e) => setTotalAmount(e.target.value)}
              placeholder="0.00"
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-600">
              {"Already Paid (GH\u20B5)"}
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={paidAmount}
              onChange={(e) => setPaidAmount(e.target.value)}
              placeholder="0.00"
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-600">
              Due Date (Optional)
            </label>
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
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
            {submitting ? "Saving..." : "Save Record"}
          </button>
        </div>
      </form>

      {loading ? (
        <p className="text-sm text-zinc-500">Loading debt records...</p>
      ) : debts.length === 0 ? (
        <div className="rounded-xl border border-zinc-200 bg-white p-6 text-center text-sm text-zinc-500">
          No debts or credit records yet.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {debts.map((debt) => {
            const remaining = Math.max(0, debt.totalAmount - debt.paidAmount);
            const settled = remaining === 0;
            const pct =
              debt.totalAmount > 0
                ? Math.min(100, Math.round((debt.paidAmount / debt.totalAmount) * 100))
                : 0;

            return (
              <div
                key={debt.id}
                className="rounded-xl border border-zinc-200 bg-white p-5 shadow-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-semibold text-zinc-900">
                        {debt.counterparty}
                      </h3>
                      <span
                        className={
                          "rounded px-1.5 py-0.5 text-xs font-medium " +
                          (debt.kind === "receivable"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-amber-50 text-amber-700")
                        }
                      >
                        {kindLabel[debt.kind]}
                      </span>
                      {environment === "combined" && (
                        <span className="rounded bg-zinc-100 px-1.5 py-0.5 text-xs capitalize text-zinc-600">
                          {debt.environment}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-zinc-500">
                      {formatCurrency(debt.paidAmount)} paid of {formatCurrency(debt.totalAmount)}
                      {debt.dueDate ? " - Due " + debt.dueDate : ""}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleDelete(debt.id)}
                    className="text-xs font-medium text-rose-600 hover:underline"
                  >
                    Delete
                  </button>
                </div>

                <div className="mt-3 h-2.5 w-full rounded-full bg-zinc-100">
                  <div
                    className={
                      "h-2.5 rounded-full transition-all " +
                      (settled ? "bg-emerald-600" : "bg-amber-500")
                    }
                    style={{ width: pct + "%" }}
                  />
                </div>

                <div className="mt-2 flex justify-between text-xs text-zinc-500">
                  <span>{pct}% settled</span>
                  <span className={settled ? "font-semibold text-emerald-600" : "font-medium"}>
                    {settled ? "Settled" : formatCurrency(remaining) + " remaining"}
                  </span>
                </div>

                {!settled && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      value={paymentInputs[debt.id] || ""}
                      onChange={(e) =>
                        setPaymentInputs((prev) => ({
                          ...prev,
                          [debt.id]: e.target.value,
                        }))
                      }
                      placeholder="Payment"
                      className="w-32 rounded-lg border border-zinc-300 px-3 py-1.5 text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => handlePayment(debt)}
                      className="rounded-lg bg-zinc-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-zinc-800"
                    >
                      Record Payment
                    </button>
                    <button
                      type="button"
                      onClick={() => handlePayment(debt, remaining)}
                      className="rounded-lg border border-zinc-300 px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-100"
                    >
                      Mark Settled
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
