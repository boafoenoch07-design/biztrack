"use client";

import { useEffect, useState } from "react";
import { CreateTransactionInput } from "@/services/transactions";
import { RecordEnvironment, TransactionType, ViewEnvironment } from "@/types/finance";

interface TransactionFormProps {
  activeEnvironment: ViewEnvironment;
  onAdd: (input: CreateTransactionInput) => Promise<void>;
}

const categoryPresets: Record<RecordEnvironment, string[]> = {
  personal: ["Salary", "Groceries", "Utilities", "Transport", "Rent", "Health", "Other"],
  business: ["Sales", "Stock", "Operations", "Rent", "Marketing", "Utilities", "Other"],
};

export default function TransactionForm({ activeEnvironment, onAdd }: TransactionFormProps) {
  const defaultEnv: RecordEnvironment =
    activeEnvironment === "business" ? "business" : "personal";

  const [environment, setEnvironment] = useState<RecordEnvironment>(defaultEnv);
  const [type, setType] = useState<TransactionType>("expense");
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(""); useEffect(() => { setDate(new Date().toISOString().split("T")[0]); }, []);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (activeEnvironment === "personal" || activeEnvironment === "business") {
      setEnvironment(activeEnvironment);
    }
  }, [activeEnvironment]);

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
      await onAdd({
        environment,
        type,
        category: category || "General",
        description,
        amount: numericAmount,
        date,
      });
      setCategory("");
      setDescription("");
      setAmount("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save transaction.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-xl border border-zinc-200 bg-white p-5 shadow-xs"
    >
      <h2 className="text-base font-semibold text-zinc-900">Add Transaction</h2>

      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <label className="block text-xs font-medium text-zinc-600">Environment</label>
          <select
            value={environment}
            onChange={(e) => setEnvironment(e.target.value as RecordEnvironment)}
            className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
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
            className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
          >
            <option value="income">Income / Sale</option>
            <option value="expense">Expense</option>
            <option value="transfer">Transfer</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-zinc-600">Category</label>
          <input
            type="text"
            required
            list="category-presets"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            placeholder="e.g. Sales, Groceries"
            className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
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
            className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-zinc-600">Amount (GHâ‚µ)</label>
          <input
            type="number"
            step="0.01"
            min="0.01"
            required
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0.00"
            className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-zinc-600">Date</label>
          <input
            type="date"
            required
            value={date}
            onChange={(e) => setDate(e.target.value)}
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
          {submitting ? "Saving..." : "Save Transaction"}
        </button>
      </div>
    </form>
  );
}

