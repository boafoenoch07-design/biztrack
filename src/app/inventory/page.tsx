"use client";

import { useCallback, useEffect, useState } from "react";
import { useEnvironment } from "@/components/layout/EnvironmentContext";
import { formatCurrency } from "@/lib/format";
import {
  createInventoryItem,
  deleteInventoryItem,
  getInventoryItems,
  updateInventoryQuantity,
} from "@/services/inventory";
import { InventoryItem } from "@/types/finance";

export default function InventoryPage() {
  const { environment, setEnvironment, activeBusinessId } = useEnvironment();
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [sheetOpen, setSheetOpen] = useState(false);

  const [name, setName] = useState("");
  const [sku, setSku] = useState("");
  const [category, setCategory] = useState("General");
  const [quantity, setQuantity] = useState("1");
  const [unitCost, setUnitCost] = useState("");
  const [sellingPrice, setSellingPrice] = useState("");
  const [lowStockThreshold, setLowStockThreshold] = useState("5");
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    if (!activeBusinessId) {
      setItems([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const data = await getInventoryItems(activeBusinessId);
      setItems(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load inventory.");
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
      await createInventoryItem({
        businessId: activeBusinessId,
        name,
        sku: sku || undefined,
        category,
        quantity: Number(quantity) || 0,
        unitCost: Number(unitCost) || 0,
        sellingPrice: Number(sellingPrice) || 0,
        lowStockThreshold: Number(lowStockThreshold) || 0,
      });
      setName("");
      setSku("");
      setQuantity("1");
      setUnitCost("");
      setSellingPrice("");
      setSheetOpen(false);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save item.");
    } finally {
      setSaving(false);
    }
  }

  async function adjustQty(item: InventoryItem, delta: number) {
    const nextQty = Math.max(0, item.quantity + delta);
    setItems((prev) =>
      prev.map((i) => (i.id === item.id ? { ...i, quantity: nextQty } : i))
    );
    try {
      await updateInventoryQuantity(item.id, nextQty);
    } catch {
      await loadData();
    }
  }

  async function handleDelete(id: string) {
    await deleteInventoryItem(id);
    setItems((prev) => prev.filter((i) => i.id !== id));
  }

  if (environment === "personal" || !activeBusinessId) {
    return (
      <div className="rounded-2xl border border-zinc-200 bg-white p-6 text-center shadow-sm">
        <h1 className="text-xl font-bold text-zinc-900">Inventory</h1>
        <p className="mt-2 text-sm text-zinc-600">
          Switch to a Business workspace to track stock, unit costs, and low-stock alerts.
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

  const totalValue = items.reduce((s, i) => s + i.quantity * i.unitCost, 0);
  const lowStockCount = items.filter((i) => i.quantity <= i.lowStockThreshold).length;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900">Inventory</h1>
          <p className="mt-0.5 text-sm text-zinc-600">Stock levels & low-stock alerts.</p>
        </div>
        <button
          type="button"
          onClick={() => setSheetOpen(true)}
          className="rounded-xl bg-emerald-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-emerald-700 active:scale-95"
        >
          + Add Item
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-medium uppercase text-zinc-500">Stock Value</p>
          <p className="mt-1 text-lg font-bold text-zinc-900">{formatCurrency(totalValue)}</p>
        </div>
        <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-medium uppercase text-zinc-500">Low Stock</p>
          <p className={`mt-1 text-lg font-bold ${lowStockCount > 0 ? "text-amber-600" : "text-emerald-600"}`}>
            {lowStockCount} items
          </p>
        </div>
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
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-200 bg-white p-8 text-center text-sm text-zinc-500">
          No inventory items yet. Tap &ldquo;+ Add Item&rdquo; to add your first product.
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item) => {
            const isLow = item.quantity <= item.lowStockThreshold;
            return (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="truncate text-sm font-semibold text-zinc-900">{item.name}</p>
                    {isLow && (
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                        Low
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-zinc-500">
                    {item.category} Â· Cost {formatCurrency(item.unitCost)} Â· Sell {formatCurrency(item.sellingPrice)}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => adjustQty(item, -1)}
                    className="h-8 w-8 rounded-lg border border-zinc-200 text-sm font-bold text-zinc-700 active:scale-95"
                  >
                    -
                  </button>
                  <span className="min-w-[2rem] text-center text-sm font-semibold text-zinc-900">
                    {item.quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => adjustQty(item, 1)}
                    className="h-8 w-8 rounded-lg border border-zinc-200 text-sm font-bold text-zinc-700 active:scale-95"
                  >
                    +
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(item.id)}
                    className="ml-1 rounded-lg px-2 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50"
                  >
                    Del
                  </button>
                </div>
              </div>
            );
          })}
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
            className="relative max-h-[90vh] w-full overflow-y-auto rounded-t-3xl border border-zinc-200 bg-white p-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-2xl sm:max-w-md sm:rounded-2xl sm:pb-5"
          >
            <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-zinc-300 sm:hidden" />
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-zinc-900">Add Inventory Item</h2>
              <button type="button" onClick={() => setSheetOpen(false)} className="text-xs font-semibold text-zinc-500">
                Cancel
              </button>
            </div>
            <div className="mt-4 space-y-3">
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Item name"
                className="h-10 w-full rounded-xl border border-zinc-300 px-3 text-sm"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  placeholder="Category"
                  className="h-10 w-full rounded-xl border border-zinc-300 px-3 text-sm"
                />
                <input
                  type="text"
                  value={sku}
                  onChange={(e) => setSku(e.target.value)}
                  placeholder="SKU (optional)"
                  className="h-10 w-full rounded-xl border border-zinc-300 px-3 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-zinc-500">Quantity</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    className="mt-1 h-10 w-full rounded-xl border border-zinc-300 px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-500">Low-Stock Alert</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={lowStockThreshold}
                    onChange={(e) => setLowStockThreshold(e.target.value)}
                    className="mt-1 h-10 w-full rounded-xl border border-zinc-300 px-3 text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-zinc-500">Unit Cost</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={unitCost}
                    onChange={(e) => setUnitCost(e.target.value)}
                    placeholder="0.00"
                    className="mt-1 h-10 w-full rounded-xl border border-zinc-300 px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-500">Selling Price</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={sellingPrice}
                    onChange={(e) => setSellingPrice(e.target.value)}
                    placeholder="0.00"
                    className="mt-1 h-10 w-full rounded-xl border border-zinc-300 px-3 text-sm"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={saving}
                className="w-full rounded-xl bg-emerald-600 py-3 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                {saving ? "Saving..." : "Save Item"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
