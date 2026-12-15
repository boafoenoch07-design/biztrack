"use client";

import { useCallback, useEffect, useState } from "react";
import { useEnvironment } from "@/components/layout/EnvironmentContext";
import TransactionForm from "@/components/transactions/TransactionForm";
import TransactionList from "@/components/transactions/TransactionList";
import {
  createTransaction,
  CreateTransactionInput,
  deleteTransaction,
  getTransactions,
  updateTransaction,
} from "@/services/transactions";
import { Transaction } from "@/types/finance";

export default function TransactionsPage() {
  const { environment } = useEnvironment();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [editing, setEditing] = useState<Transaction | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await getTransactions(environment);
      setTransactions(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load transactions.");
    } finally {
      setLoading(false);
    }
  }, [environment]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleAdd(input: CreateTransactionInput) {
    await createTransaction(input);
    await loadData();
  }

  async function handleUpdate(id: string, input: CreateTransactionInput) {
    await updateTransaction(id, input);
    setEditing(null);
    await loadData();
  }

  async function handleDelete(id: string) {
    await deleteTransaction(id);
    if (editing?.id === id) setEditing(null);
    setTransactions((prev) => prev.filter((t) => t.id !== id));
  }

  function handleEdit(tx: Transaction) {
    setEditing(tx);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-zinc-900">Transactions</h1>
        <p className="mt-1 text-sm text-zinc-600">
          {environment === "combined"
            ? "Showing all personal and business transactions."
            : "Managing " + environment + " income, expenses, MoMo, and transfers."}
        </p>
      </div>

      <TransactionForm
        activeEnvironment={environment}
        onAdd={handleAdd}
        editingTransaction={editing}
        onUpdate={handleUpdate}
        onCancelEdit={() => setEditing(null)}
      />

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-3 rounded-2xl border border-zinc-200 bg-white p-4">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-14 animate-pulse rounded-xl bg-zinc-100" />
          ))}
        </div>
      ) : (
        <TransactionList
          transactions={transactions}
          activeEnvironment={environment}
          onEdit={handleEdit}
          onDelete={handleDelete}
        />
      )}
    </div>
  );
}
