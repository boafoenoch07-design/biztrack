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
} from "@/services/transactions";
import { Transaction } from "@/types/finance";

export default function TransactionsPage() {
  const { environment } = useEnvironment();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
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

  async function handleDelete(id: string) {
    await deleteTransaction(id);
    setTransactions((prev) => prev.filter((t) => t.id !== id));
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-zinc-900">Transactions</h1>
        <p className="mt-1 text-sm text-zinc-600">
          {environment === "combined"
            ? "Showing all personal and business transactions."
            : "Managing " + environment + " income, expenses, and transfers."}
        </p>
      </div>

      <TransactionForm activeEnvironment={environment} onAdd={handleAdd} />

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-zinc-500">Loading transactions...</p>
      ) : (
        <TransactionList
          transactions={transactions}
          activeEnvironment={environment}
          onDelete={handleDelete}
        />
      )}
    </div>
  );
}
