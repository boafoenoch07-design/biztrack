import { assertNonEmpty, assertNonNegativeAmount } from "@/lib/finance";
import { createClient } from "@/lib/supabase/client";
import { InventoryItem } from "@/types/finance";

export interface CreateInventoryItemInput {
  businessId: string;
  name: string;
  sku?: string;
  category: string;
  quantity: number;
  unitCost: number;
  sellingPrice: number;
  lowStockThreshold: number;
}

export async function getInventoryItems(businessId: string): Promise<InventoryItem[]> {
  if (!businessId) return [];
  const supabase = createClient();

  const { data, error } = await supabase
    .from("inventory_items")
    .select("*")
    .eq("business_id", businessId)
    .order("name", { ascending: true });

  if (error) {
    throw new Error(error.message);
  }

  return (data || []).map((row) => ({
    id: row.id,
    businessId: row.business_id,
    name: row.name,
    sku: row.sku || undefined,
    category: row.category || "General",
    quantity: Number(row.quantity),
    unitCost: Number(row.unit_cost),
    sellingPrice: Number(row.selling_price),
    lowStockThreshold: Number(row.low_stock_threshold),
  }));
}

export async function createInventoryItem(
  input: CreateInventoryItemInput
): Promise<InventoryItem> {
  const businessId = assertNonEmpty(input.businessId, "Business workspace");
  const name = assertNonEmpty(input.name, "Item name");
  const category = assertNonEmpty(input.category || "General", "Category");
  const quantity = assertNonNegativeAmount(input.quantity, "Quantity");
  const unitCost = assertNonNegativeAmount(input.unitCost, "Unit cost");
  const sellingPrice = assertNonNegativeAmount(input.sellingPrice, "Selling price");
  const lowStockThreshold = assertNonNegativeAmount(
    input.lowStockThreshold,
    "Low-stock threshold"
  );

  const supabase = createClient();
  const { data, error } = await supabase
    .from("inventory_items")
    .insert({
      business_id: businessId,
      name,
      sku: input.sku?.trim() || null,
      category,
      quantity,
      unit_cost: unitCost,
      selling_price: sellingPrice,
      low_stock_threshold: lowStockThreshold,
    })
    .select()
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return {
    id: data.id,
    businessId: data.business_id,
    name: data.name,
    sku: data.sku || undefined,
    category: data.category,
    quantity: Number(data.quantity),
    unitCost: Number(data.unit_cost),
    sellingPrice: Number(data.selling_price),
    lowStockThreshold: Number(data.low_stock_threshold),
  };
}

export async function updateInventoryQuantity(id: string, newQty: number): Promise<void> {
  const safeQty = assertNonNegativeAmount(Math.max(0, newQty), "Quantity");
  const supabase = createClient();
  const { error } = await supabase
    .from("inventory_items")
    .update({ quantity: safeQty, updated_at: new Date().toISOString() })
    .eq("id", id);

  if (error) {
    throw new Error(error.message);
  }
}

export async function deleteInventoryItem(id: string): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase.from("inventory_items").delete().eq("id", id);
  if (error) {
    throw new Error(error.message);
  }
}
