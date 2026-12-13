"use client";

import { useState } from "react";
import { formatCurrency } from "@/lib/format";
import { Transaction, TransactionType, ViewEnvironment } from "@/types/finance";

interface TransactionListProps {
  transactions: Transaction[];
  activeEnvironment: ViewEnvironment;
  onDelete: (id: string) => Promise<void>;
}

export default function TransactionList({
  transactions,
  activeEnvironment,
  onDelete,
}: TransactionListProps) {
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | TransactionType>("all");
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const filtered = transactions.filter((tx) => {
    const matchesType = typeFilter === "all" || tx.type === typeFilter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      tx.description.toLowerCase().includes(q) ||
      tx.category.toLowerCase().includes(q);
    return matchesType && matchesSearch;
  });

  async function handleDelete(id: string) {
    setDeletingId(id);
    try {
      await onDelete(id);
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <section className="rounded-xl border border-zinc-200 bg-white p-5 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-base font-semibold text-zinc-900">Transaction History</h2>
        <div className="flex flex-wrap gap-2">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search description or category..."
            className="rounded-lg border border-zinc-300 px-3 py-1.5 text-sm"
          />
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as "all" | TransactionType)}
            className="rounded-lg border border-zinc-300 px-3 py-1.5 text-sm"
          >
            <option value="all">All Types</option>
            <option value="income">Income</option>
            <option value="expense">Expense</option>
            <option value="transfer">Transfer</option>
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <p className="mt-6 text-center text-sm text-zinc-500">
          No transactions found. Add your first one above!
        </p>
      ) : (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-zinc-200 text-xs uppercase text-zinc-500">
                <th className="py-2 pr-4">Date</th>
                <th className="py-2 pr-4">Description</th>
                <th className="py-2 pr-4">Category</th>
                {activeEnvironment === "combined" && <th className="py-2 pr-4">Env</th>}
                <th className="py-2 pr-4">Type</th>
                <th className="py-2 pr-4 text-right">Amount</th>
                <th className="py-2 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {filtered.map((tx) => (
                <tr key={tx.id}>
                  <td className="py-3 pr-4 text-zinc-500">{tx.date}</td>
                  <td className="py-3 pr-4 font-medium text-zinc-900">{tx.description}</td>
                  <td className="py-3 pr-4 text-zinc-600">{tx.category}</td>
                  {activeEnvironment === "combined" && (
                    <td className="py-3 pr-4">
                      <span className="rounded bg-zinc-100 px-2 py-0.5 text-xs capitalize text-zinc-700">
                        {tx.environment}
                      </span>
                    </td>
                  )}
                  <td className="py-3 pr-4 capitalize text-zinc-600">{tx.type}</td>
                  <td
                    className={
                      "py-3 pr-4 text-right font-semibold " +
                      (tx.type === "income"
                        ? "text-emerald-600"
                        : tx.type === "expense"
                        ? "text-rose-600"
                        : "text-blue-600")
                    }
                  >
                    {tx.type === "income" ? "+" : tx.type === "expense" ? "-" : ""}
                    {formatCurrency(tx.amount)}
                  </td>
                  <td className="py-3 text-right">
                    <button
                      type="button"
                      disabled={deletingId === tx.id}
                      onClick={() => handleDelete(tx.id)}
                      className="text-xs font-medium text-rose-600 hover:underline disabled:opacity-50"
                    >
                      {deletingId === tx.id ? "Deleting..." : "Delete"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
