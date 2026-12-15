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
}

const categoryPresets: Record<RecordEnvironment, string[]> = {
  personal: ["Salary", "Groceries", "Utilities", "Transport", "Rent", "Health", "Other"],
  business: ["Sales", "Stock", "Operations", "Rent", "Marketing", "Utilities", "Other"],
};

const channels = Object.entries(PAYMENT_METHOD_LABELS) as [PaymentMethod, string][];

export default function TransactionForm({
  activeEnvironment,
  onAdd,
  editingTransaction,
  onUpdate,
  onCancelEdit,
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
        category: category || "General",
        description,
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
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save transaction.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm"
    >
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold text-zinc-900">
          {editingTransaction ? "Edit Transaction" : "Add Transaction"}
        </h2>
        {editingTransaction && onCancelEdit && (
          <button
            type="button"
            onClick={() => {
              resetForm();
              onCancelEdit();
            }}
            className="text-xs font-semibold text-zinc-500 hover:text-zinc-800"
          >
            Cancel edit
          </button>
        )}
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <label className="block text-xs font-medium text-zinc-600">Environment</label>
          <select
            value={environment}
            onChange={(e) => setEnvironment(e.target.value as RecordEnvironment)}
            className="mt-1 h-10 w-full rounded-xl border border-zinc-300 px-3 text-sm"
          >
            <option value="personal">Personal</option>
            <option value="business">Business</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-zinc-600">Type</label>
          <select
            value={type}
            onChange={(e) => setType(e.target.value as TransactionType)}
            className="mt-1 h-10 w-full rounded-xl border border-zinc-300 px-3 text-sm"
          >
            <option value="income">Income / Sale</option>
            <option value="expense">Expense</option>
            <option value="transfer">Transfer</option>
          </select>
        </div>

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

        <div>
          <label className="block text-xs font-medium text-zinc-600">Category</label>
          <input
            type="text"
            required
            list="category-presets"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            placeholder="e.g. Sales, Groceries"
            className="mt-1 h-10 w-full rounded-xl border border-zinc-300 px-3 text-sm"
          />
          <datalist id="category-presets">
            {categoryPresets[environment].map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
        </div>

        <div>
          <label className="block text-xs font-medium text-zinc-600">Description</label>
          <input
            type="text"
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="What was this for?"
            className="mt-1 h-10 w-full rounded-xl border border-zinc-300 px-3 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-zinc-600">
            Amount ({settings.currency})
          </label>
          <input
            type="number"
            step="0.01"
            min="0.01"
            required
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0.00"
            className="mt-1 h-10 w-full rounded-xl border border-zinc-300 px-3 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-zinc-600">Date</label>
          <input
            type="date"
            required
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="mt-1 h-10 w-full rounded-xl border border-zinc-300 px-3 text-sm"
          />
        </div>
      </div>

      {error && <p className="mt-3 text-sm text-rose-600">{error}</p>}

      <div className="mt-4 flex justify-end gap-2">
        <button
          type="submit"
          disabled={submitting}
          className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
        >
          {submitting
            ? "Saving..."
            : editingTransaction
            ? "Update Transaction"
            : "Save Transaction"}
        </button>
      </div>
    </form>
  );
}
