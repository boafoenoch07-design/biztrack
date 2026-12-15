"use client";

import { useEffect, useState } from "react";
import { useEnvironment } from "@/components/layout/EnvironmentContext";
import { CreateTransactionInput } from "@/services/transactions";
import {
  GHANA_BANKS,
  PAYMENT_METHOD_LABELS,
  PaymentMethod,
  RecordEnvironment,
  Transaction,
  TransactionType,
  ViewEnvironment,
} from "@/types/finance";

interface TransactionFormProps {
  activeEnvironment: ViewEnvironment;
  onAdd: (input: CreateTransactionInput) => Promise<void>;
  editingTransaction?: Transaction | null;
  onUpdate?: (id: string, input: CreateTransactionInput) => Promise<void>;
  onCancelEdit?: () => void;
  onDone?: () => void;
}

const categoryPresets: Record<RecordEnvironment, string[]> = {
  personal: ["Groceries", "Transport", "Utilities", "Salary", "Rent", "Health"],
  business: ["Sales", "Stock", "Operations", "Utilities", "Marketing", "Rent"],
};

const channels = Object.entries(PAYMENT_METHOD_LABELS) as [PaymentMethod, string][];

export default function TransactionForm({
  activeEnvironment,
  onAdd,
  editingTransaction,
  onUpdate,
  onCancelEdit,
  onDone,
}: TransactionFormProps) {
  const { settings } = useEnvironment();
  const defaultEnv: RecordEnvironment =
    activeEnvironment === "business" ? "business" : "personal";

  const [environment, setEnvironment] = useState<RecordEnvironment>(defaultEnv);
  const [type, setType] = useState<TransactionType>("expense");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cash");
  const [bankName, setBankName] = useState<string>(GHANA_BANKS[0]);
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setDate(new Date().toISOString().split("T")[0]);
  }, []);

  useEffect(() => {
    if (editingTransaction) {
      setEnvironment(editingTransaction.environment);
      setType(editingTransaction.type);
      setPaymentMethod(editingTransaction.paymentMethod ?? "cash");
      setBankName(editingTransaction.bankName ?? GHANA_BANKS[0]);
      setCategory(editingTransaction.category);
      setDescription(editingTransaction.description);
      setAmount(String(editingTransaction.amount));
      setDate(editingTransaction.date);
      setError("");
    }
  }, [editingTransaction]);

  useEffect(() => {
    if (!editingTransaction && (activeEnvironment === "personal" || activeEnvironment === "business")) {
      setEnvironment(activeEnvironment);
    }
  }, [activeEnvironment, editingTransaction]);

  function resetForm() {
    setCategory("");
    setDescription("");
    setAmount("");
    setPaymentMethod("cash");
    setBankName(GHANA_BANKS[0]);
    setError("");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const numericAmount = parseFloat(amount);
    if (isNaN(numericAmount) || numericAmount <= 0) {
      setError("Enter a valid amount greater than 0.");
      return;
    }

    setSubmitting(true);
    setError("");
    try {
      const payload: CreateTransactionInput = {
        environment,
        type,
        category: category.trim() || "General",
        description: description.trim() || category.trim() || "Transaction",
        amount: numericAmount,
        date,
        paymentMethod,
        bankName: paymentMethod === "bank" ? bankName : undefined,
      };

      if (editingTransaction && onUpdate) {
        await onUpdate(editingTransaction.id, payload);
      } else {
        await onAdd(payload);
      }
      resetForm();
      onDone?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save transaction.");
    } finally {
      setSubmitting(false);
    }
  }

  const typeOptions: { value: TransactionType; label: string }[] = [
    { value: "expense", label: "Expense" },
    { value: "income", label: "Income" },
    { value: "transfer", label: "Transfer" },
  ];

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold text-zinc-900">
          {editingTransaction ? "Edit Transaction" : "New Transaction"}
        </h2>
        {onCancelEdit && (
          <button
            type="button"
            onClick={() => {
              resetForm();
              onCancelEdit();
            }}
            className="text-xs font-semibold text-zinc-500 hover:text-zinc-800"
          >
            Cancel
          </button>
        )}
      </div>

      {/* Type pill toggle */}
      <div className="grid grid-cols-3 rounded-xl bg-zinc-100 p-1">
        {typeOptions.map((opt) => {
          const active = type === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => setType(opt.value)}
              className={
                "rounded-lg py-2 text-xs font-semibold transition active:scale-95 " +
                (active
                  ? opt.value === "income"
                    ? "bg-emerald-600 text-white shadow-sm"
                    : opt.value === "expense"
                    ? "bg-rose-600 text-white shadow-sm"
                    : "bg-zinc-900 text-white shadow-sm"
                  : "text-zinc-600")
              }
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      {/* Amount */}
      <div>
        <label className="block text-xs font-medium text-zinc-600">
          Amount ({settings.currency})
        </label>
        <input
          type="number"
          inputMode="decimal"
          step="0.01"
          min="0.01"
          required
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="0.00"
          className="mt-1 h-11 w-full rounded-xl border border-zinc-300 px-3.5 text-lg font-semibold"
        />
      </div>

      {/* Category + Quick Chips */}
      <div>
        <label className="block text-xs font-medium text-zinc-600">Category</label>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {categoryPresets[environment].map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCategory(c)}
              className={
                "rounded-full border px-2.5 py-1 text-xs font-medium transition active:scale-95 " +
                (category === c
                  ? "border-emerald-600 bg-emerald-50 text-emerald-700"
                  : "border-zinc-200 bg-zinc-50 text-zinc-600")
              }
            >
              {c}
            </button>
          ))}
        </div>
        <input
          type="text"
          required
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          placeholder="Or type category..."
          className="mt-2 h-10 w-full rounded-xl border border-zinc-300 px-3 text-sm"
        />
      </div>

      {/* Description */}
      <div>
        <label className="block text-xs font-medium text-zinc-600">Note (optional)</label>
        <input
          type="text"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="What was this for?"
          className="mt-1 h-10 w-full rounded-xl border border-zinc-300 px-3 text-sm"
        />
      </div>

      {/* Payment Channel */}
      <div>
        <label className="block text-xs font-medium text-zinc-600">Payment Channel</label>
        <select
          value={paymentMethod}
          onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
          className="mt-1 h-10 w-full rounded-xl border border-zinc-300 px-3 text-sm"
        >
          {channels.map(([val, label]) => (
            <option key={val} value={val}>
              {label}
            </option>
          ))}
        </select>
      </div>

      {paymentMethod === "bank" && (
        <div>
          <label className="block text-xs font-medium text-zinc-600">Ghana Bank</label>
          <select
            value={bankName}
            onChange={(e) => setBankName(e.target.value)}
            className="mt-1 h-10 w-full rounded-xl border border-zinc-300 px-3 text-sm"
          >
            {GHANA_BANKS.map((bank) => (
              <option key={bank} value={bank}>
                {bank}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Environment + Date side by side */}
      <div className="grid grid-cols-2 gap-3">
        <div className="min-w-0">
          <label className="block text-xs font-medium text-zinc-600">Account</label>
          <select
            value={environment}
            onChange={(e) => setEnvironment(e.target.value as RecordEnvironment)}
            className="mt-1 h-10 w-full min-w-0 rounded-xl border border-zinc-300 px-2.5 text-sm"
          >
            <option value="personal">Personal</option>
            <option value="business">Business</option>
          </select>
        </div>

        <div className="min-w-0">
          <label className="block text-xs font-medium text-zinc-600">Date</label>
          <input
            type="date"
            required
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="mt-1 h-10 w-full min-w-0 max-w-full rounded-xl border border-zinc-300 px-2.5 text-sm"
          />
        </div>
      </div>

      {error && <p className="text-sm text-rose-600">{error}</p>}

      <button
        type="submit"
        disabled={submitting}
        className="w-full rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-50 active:scale-95"
      >
        {submitting
          ? "Saving..."
          : editingTransaction
          ? "Update Transaction"
          : "Save Transaction"}
      </button>
    </form>
  );
}
