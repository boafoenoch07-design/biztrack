"use client";

import { useState } from "react";
import { formatCurrency, formatDisplayDate } from "@/lib/format";
import {
  PAYMENT_METHOD_LABELS,
  PaymentMethod,
  Transaction,
  TransactionType,
  ViewEnvironment,
} from "@/types/finance";

interface TransactionListProps {
  transactions: Transaction[];
  activeEnvironment: ViewEnvironment;
  onEdit?: (tx: Transaction) => void;
  onDelete: (id: string) => Promise<void>;
}

const channels = Object.entries(PAYMENT_METHOD_LABELS) as [PaymentMethod, string][];

export default function TransactionList({
  transactions,
  activeEnvironment,
  onEdit,
  onDelete,
}: TransactionListProps) {
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | TransactionType>("all");
  const [channelFilter, setChannelFilter] = useState<"all" | PaymentMethod>("all");
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const filtered = transactions.filter((tx) => {
    const matchesType = typeFilter === "all" || tx.type === typeFilter;
    const ch = tx.paymentMethod ?? "cash";
    const matchesChannel = channelFilter === "all" || ch === channelFilter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      tx.description.toLowerCase().includes(q) ||
      tx.category.toLowerCase().includes(q);
    return matchesType && matchesChannel && matchesSearch;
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
    <section className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <h2 className="text-base font-semibold text-zinc-900">
          Transaction History ({filtered.length})
        </h2>
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search description or category..."
            className="h-10 w-full rounded-xl border border-zinc-300 px-3 text-sm sm:w-52"
          />
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as "all" | TransactionType)}
            className="h-10 w-full rounded-xl border border-zinc-300 px-3 text-sm sm:w-32"
          >
            <option value="all">All Types</option>
            <option value="income">Income</option>
            <option value="expense">Expense</option>
            <option value="transfer">Transfer</option>
          </select>
          <select
            value={channelFilter}
            onChange={(e) => setChannelFilter(e.target.value as "all" | PaymentMethod)}
            className="h-10 w-full rounded-xl border border-zinc-300 px-3 text-sm sm:w-36"
          >
            <option value="all">All Channels</option>
            {channels.map(([val, label]) => (
              <option key={val} value={val}>
                {label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="mt-5 rounded-xl border border-dashed border-zinc-200 p-6 text-center">
          <p className="text-sm text-zinc-500">
            No transactions found. Add your first one above!
          </p>
        </div>
      ) : (
        <>
          {/* Mobile Card Layout */}
          <div className="mt-4 divide-y divide-zinc-100 md:hidden">
            {filtered.map((tx) => {
              const chLabel = PAYMENT_METHOD_LABELS[tx.paymentMethod ?? "cash"];
              return (
                <div key={tx.id} className="flex items-start justify-between gap-3 py-3.5">
                  <div className="flex min-w-0 items-start gap-3">
                    <span
                      className={
                        "mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-bold " +
                        (tx.type === "income"
                          ? "bg-emerald-50 text-emerald-600"
                          : tx.type === "expense"
                          ? "bg-rose-50 text-rose-600"
                          : "bg-blue-50 text-blue-600")
                      }
                    >
                      {tx.type === "income" ? "+" : tx.type === "expense" ? "-" : "~"}
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="truncate text-sm font-medium text-zinc-900">
                          {tx.description}
                        </p>
                        {activeEnvironment === "combined" && (
                          <span className="rounded bg-zinc-100 px-1.5 py-0.5 text-[11px] capitalize text-zinc-600">
                            {tx.environment}
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-zinc-500">
                        {tx.category} Â· {chLabel} Â· {formatDisplayDate(tx.date)}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-col items-end gap-1">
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
                    <div className="flex items-center gap-2.5">
                      {onEdit && (
                        <button
                          type="button"
                          onClick={() => onEdit(tx)}
                          className="text-xs font-medium text-emerald-600 hover:underline"
                        >
                          Edit
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={deletingId === tx.id}
                        onClick={() => handleDelete(tx.id)}
                        className="text-xs font-medium text-rose-600 hover:underline disabled:opacity-50"
                      >
                        {deletingId === tx.id ? "Deleting..." : "Delete"}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Table Layout */}
          <div className="mt-4 hidden overflow-x-auto md:block">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-zinc-200 text-xs uppercase text-zinc-500">
                  <th className="py-2 pr-4">Date</th>
                  <th className="py-2 pr-4">Description</th>
                  <th className="py-2 pr-4">Category</th>
                  <th className="py-2 pr-4">Channel</th>
                  {activeEnvironment === "combined" && <th className="py-2 pr-4">Env</th>}
                  <th className="py-2 pr-4">Type</th>
                  <th className="py-2 pr-4 text-right">Amount</th>
                  <th className="py-2 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {filtered.map((tx) => (
                  <tr key={tx.id}>
                    <td className="py-3 pr-4 text-zinc-500">
                      {formatDisplayDate(tx.date)}
                    </td>
                    <td className="py-3 pr-4 font-medium text-zinc-900">{tx.description}</td>
                    <td className="py-3 pr-4 text-zinc-600">{tx.category}</td>
                    <td className="py-3 pr-4">
                      <span className="rounded bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-700">
                        {PAYMENT_METHOD_LABELS[tx.paymentMethod ?? "cash"]}
                      </span>
                    </td>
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
                      <div className="inline-flex items-center gap-3">
                        {onEdit && (
                          <button
                            type="button"
                            onClick={() => onEdit(tx)}
                            className="text-xs font-medium text-emerald-600 hover:underline"
                          >
                            Edit
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={deletingId === tx.id}
                          onClick={() => handleDelete(tx.id)}
                          className="text-xs font-medium text-rose-600 hover:underline disabled:opacity-50"
                        >
                          {deletingId === tx.id ? "Deleting..." : "Delete"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
