"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEnvironment } from "@/components/layout/EnvironmentContext";
import { getCached, setCached } from "@/lib/swrCache";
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

function TransactionsContent() {
  const { environment } = useEnvironment();
  const searchParams = useSearchParams();
  const router = useRouter();

  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [editing, setEditing] = useState<Transaction | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (searchParams.get("add") === "1") {
      setEditing(null);
      setSheetOpen(true);
      router.replace("/transactions");
    }
  }, [searchParams, router]);

  const loadData = useCallback(async () => {
    const cacheKey = "txns:" + environment;
    const cached = getCached<Transaction[]>(cacheKey);
    if (cached) {
      setTransactions(cached);
      setLoading(false);
    } else {
      setLoading(true);
    }
    setError("");
    try {
      const data = await getTransactions(environment);
      setTransactions(data);
      setCached(cacheKey, data);
    } catch (err) {
      if (!cached) {
        setError(err instanceof Error ? err.message : "Failed to load transactions.");
      }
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
    if (editing?.id === id) {
      setEditing(null);
      setSheetOpen(false);
    }
    setTransactions((prev) => prev.filter((t) => t.id !== id));
  }

  function handleEdit(tx: Transaction) {
    setEditing(tx);
    setSheetOpen(true);
  }

  function closeSheet() {
    setSheetOpen(false);
    setEditing(null);
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900">Transactions</h1>
          <p className="mt-0.5 text-sm text-zinc-600">
            {environment === "combined"
              ? "All personal and business records."
              : "Your " + environment + " cash, MoMo, and bank records."}
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditing(null);
            setSheetOpen(true);
          }}
          className="hidden items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 md:inline-flex"
        >
          + Add
        </button>
      </div>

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

      {/* Mobile + button */}
      <button
        type="button"
        aria-label="Add transaction"
        onClick={() => {
          setEditing(null);
          setSheetOpen(true);
        }}
        className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] right-4 z-30 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-600 text-white shadow-lg shadow-emerald-600/30 transition hover:bg-emerald-700 active:scale-95 md:hidden"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" className="h-6 w-6">
          <path d="M12 5v14M5 12h14" />
        </svg>
      </button>

      {/* Slide-up Add/Edit Bottom Sheet */}
      {sheetOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 backdrop-blur-[1px] sm:items-center sm:p-4">
          <button
            type="button"
            aria-label="Close sheet"
            onClick={closeSheet}
            className="absolute inset-0 cursor-default"
          />
          <div className="relative max-h-[90vh] w-full overflow-y-auto rounded-t-3xl border border-zinc-200 bg-white p-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-2xl sm:max-w-lg sm:rounded-2xl sm:pb-5">
            <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-zinc-300 sm:hidden" />
            <TransactionForm
              activeEnvironment={environment}
              onAdd={handleAdd}
              editingTransaction={editing}
              onUpdate={handleUpdate}
              onCancelEdit={closeSheet}
              onDone={closeSheet}
            />
          </div>
        </div>
      )}
    </div>
  );
}

export default function TransactionsPage() {
  return (
    <Suspense fallback={null}>
      <TransactionsContent />
    </Suspense>
  );
}

