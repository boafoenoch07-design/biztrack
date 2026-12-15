"use client";

import { useCallback, useEffect, useState } from "react";
import { useEnvironment } from "@/components/layout/EnvironmentContext";
import { formatCurrency } from "@/lib/format";
import {
  createInvoice,
  deleteInvoice,
  getInvoices,
  updateInvoiceStatus,
} from "@/services/invoices";
import { createTransaction } from "@/services/transactions";
import { Invoice, InvoiceLineItem } from "@/types/finance";

export default function InvoicesPage() {
  const { environment, setEnvironment, activeBusinessId } = useEnvironment();
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [sheetOpen, setSheetOpen] = useState(false);

  const [invoiceNumber, setInvoiceNumber] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [issueDate, setIssueDate] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [items, setItems] = useState<InvoiceLineItem[]>([
    { description: "", quantity: 1, unitPrice: 0 },
  ]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const today = new Date().toISOString().split("T")[0];
    setIssueDate(today);
    setInvoiceNumber("INV-" + Math.floor(1000 + Math.random() * 9000));
  }, []);

  const loadData = useCallback(async () => {
    if (!activeBusinessId) {
      setInvoices([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const data = await getInvoices(activeBusinessId);
      setInvoices(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load invoices.");
    } finally {
      setLoading(false);
    }
  }, [activeBusinessId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!activeBusinessId) return;
    setSaving(true);
    setError("");
    try {
      await createInvoice({
        businessId: activeBusinessId,
        invoiceNumber,
        customerName,
        issueDate,
        dueDate: dueDate || undefined,
        items,
      });
      setCustomerName("");
      setDueDate("");
      setItems([{ description: "", quantity: 1, unitPrice: 0 }]);
      setInvoiceNumber("INV-" + Math.floor(1000 + Math.random() * 9000));
      setSheetOpen(false);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create invoice.");
    } finally {
      setSaving(false);
    }
  }

  async function handleMarkPaid(inv: Invoice) {
    if (!activeBusinessId) return;
    await updateInvoiceStatus(inv.id, "paid");
    await createTransaction({
      environment: "business",
      businessId: activeBusinessId,
      type: "income",
      paymentMethod: "bank",
      category: "Sales",
      description: `Invoice ${inv.invoiceNumber} - ${inv.customerName}`,
      amount: inv.totalAmount,
      date: new Date().toISOString().split("T")[0],
    });
    await loadData();
  }

  async function handleDelete(id: string) {
    await deleteInvoice(id);
    setInvoices((prev) => prev.filter((i) => i.id !== id));
  }

  if (environment === "personal" || !activeBusinessId) {
    return (
      <div className="rounded-2xl border border-zinc-200 bg-white p-6 text-center shadow-sm">
        <h1 className="text-xl font-bold text-zinc-900">Invoices</h1>
        <p className="mt-2 text-sm text-zinc-600">
          Switch to a Business workspace to create customer invoices and log payments.
        </p>
        <button
          type="button"
          onClick={() => setEnvironment("business")}
          className="mt-4 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
        >
          Switch to Business
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900">Invoices</h1>
          <p className="mt-0.5 text-sm text-zinc-600">Bill customers & track payments.</p>
        </div>
        <button
          type="button"
          onClick={() => setSheetOpen(true)}
          className="rounded-xl bg-emerald-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-emerald-700 active:scale-95"
        >
          + New Invoice
        </button>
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
      ) : invoices.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-200 bg-white p-8 text-center text-sm text-zinc-500">
          No invoices yet. Tap &ldquo;+ New Invoice&rdquo; to create one.
        </div>
      ) : (
        <div className="space-y-3">
          {invoices.map((inv) => (
            <div
              key={inv.id}
              className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="truncate text-sm font-semibold text-zinc-900">
                      {inv.customerName}
                    </p>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-semibold capitalize ${
                        inv.status === "paid"
                          ? "bg-emerald-100 text-emerald-700"
                          : inv.status === "overdue"
                          ? "bg-rose-100 text-rose-700"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {inv.status}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-zinc-500">
                    {inv.invoiceNumber} Â· {inv.issueDate}
                  </p>
                </div>
                <p className="shrink-0 text-sm font-bold text-zinc-900">
                  {formatCurrency(inv.totalAmount)}
                </p>
              </div>

              <div className="mt-3 flex justify-end gap-2">
                {inv.status !== "paid" && (
                  <button
                    type="button"
                    onClick={() => handleMarkPaid(inv)}
                    className="rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                  >
                    Mark Paid
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleDelete(inv.id)}
                  className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50"
                >
                  Delete
                </button>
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
            className="relative max-h-[90vh] w-full overflow-y-auto rounded-t-3xl border border-zinc-200 bg-white p-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-2xl sm:max-w-lg sm:rounded-2xl sm:pb-5"
          >
            <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-zinc-300 sm:hidden" />
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-zinc-900">New Invoice</h2>
              <button type="button" onClick={() => setSheetOpen(false)} className="text-xs font-semibold text-zinc-500">
                Cancel
              </button>
            </div>
            <div className="mt-4 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  value={invoiceNumber}
                  onChange={(e) => setInvoiceNumber(e.target.value)}
                  placeholder="INV-1001"
                  className="h-10 w-full rounded-xl border border-zinc-300 px-3 text-sm"
                />
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Customer name"
                  className="h-10 w-full rounded-xl border border-zinc-300 px-3 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="min-w-0">
                  <label className="block text-xs text-zinc-500">Issue Date</label>
                  <input
                    type="date"
                    required
                    value={issueDate}
                    onChange={(e) => setIssueDate(e.target.value)}
                    className="mt-1 h-10 w-full min-w-0 max-w-full rounded-xl border border-zinc-300 px-2.5 text-sm"
                  />
                </div>
                <div className="min-w-0">
                  <label className="block text-xs text-zinc-500">Due Date</label>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="mt-1 h-10 w-full min-w-0 max-w-full rounded-xl border border-zinc-300 px-2.5 text-sm"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-zinc-700">Line Items</span>
                  <button
                    type="button"
                    onClick={() =>
                      setItems((prev) => [...prev, { description: "", quantity: 1, unitPrice: 0 }])
                    }
                    className="text-xs font-semibold text-emerald-600"
                  >
                    + Add Line
                  </button>
                </div>
                {items.map((item, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-2">
                    <input
                      type="text"
                      required
                      value={item.description}
                      onChange={(e) =>
                        setItems((prev) =>
                          prev.map((it, i) => (i === idx ? { ...it, description: e.target.value } : it))
                        )
                      }
                      placeholder="Item"
                      className="col-span-6 h-10 rounded-xl border border-zinc-300 px-2.5 text-sm"
                    />
                    <input
                      type="number"
                      min="1"
                      required
                      value={item.quantity}
                      onChange={(e) =>
                        setItems((prev) =>
                          prev.map((it, i) => (i === idx ? { ...it, quantity: Number(e.target.value) } : it))
                        )
                      }
                      placeholder="Qty"
                      className="col-span-2 h-10 rounded-xl border border-zinc-300 px-2 text-sm"
                    />
                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      required
                      value={item.unitPrice || ""}
                      onChange={(e) =>
                        setItems((prev) =>
                          prev.map((it, i) => (i === idx ? { ...it, unitPrice: Number(e.target.value) } : it))
                        )
                      }
                      placeholder="Price"
                      className="col-span-4 h-10 rounded-xl border border-zinc-300 px-2.5 text-sm"
                    />
                  </div>
                ))}
              </div>

              <button
                type="submit"
                disabled={saving}
                className="w-full rounded-xl bg-emerald-600 py-3 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                {saving ? "Creating..." : "Create Invoice"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
