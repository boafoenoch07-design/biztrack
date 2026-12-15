import {
  assertIsoDate,
  assertNonEmpty,
  assertPositiveAmount,
  calculateInvoiceTotal,
} from "@/lib/finance";
import { createClient } from "@/lib/supabase/client";
import { Invoice, InvoiceLineItem } from "@/types/finance";

export interface CreateInvoiceInput {
  businessId: string;
  invoiceNumber: string;
  customerName: string;
  issueDate: string;
  dueDate?: string;
  items: InvoiceLineItem[];
  notes?: string;
}

export async function getInvoices(businessId: string): Promise<Invoice[]> {
  if (!businessId) return [];
  const supabase = createClient();
  const { data, error } = await supabase
    .from("invoices")
    .select("*")
    .eq("business_id", businessId)
    .order("issue_date", { ascending: false })
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);

  return (data || []).map((row) => ({
    id: row.id,
    businessId: row.business_id,
    invoiceNumber: row.invoice_number,
    customerName: row.customer_name,
    issueDate: row.issue_date,
    dueDate: row.due_date || undefined,
    status: row.status,
    items: Array.isArray(row.items) ? row.items : [],
    totalAmount: Number(row.total_amount),
    notes: row.notes || undefined,
  }));
}

export async function createInvoice(input: CreateInvoiceInput): Promise<Invoice> {
  const businessId = assertNonEmpty(input.businessId, "Business workspace");
  const invoiceNumber = assertNonEmpty(input.invoiceNumber, "Invoice number");
  const customerName = assertNonEmpty(input.customerName, "Customer name");
  const issueDate = assertIsoDate(input.issueDate, "Issue date");
  const dueDate = input.dueDate ? assertIsoDate(input.dueDate, "Due date") : null;

  if (!input.items.length) {
    throw new Error("Add at least one line item.");
  }
  const cleanItems = input.items.map((item) => ({
    description: assertNonEmpty(item.description, "Item description"),
    quantity: assertPositiveAmount(item.quantity, "Quantity"),
    unitPrice: assertPositiveAmount(item.unitPrice, "Unit price"),
  }));
  const totalAmount = assertPositiveAmount(
    calculateInvoiceTotal(cleanItems),
    "Invoice total"
  );

  const supabase = createClient();
  const { data, error } = await supabase
    .from("invoices")
    .insert({
      business_id: businessId,
      invoice_number: invoiceNumber,
      customer_name: customerName,
      issue_date: issueDate,
      due_date: dueDate,
      status: "unpaid",
      items: cleanItems,
      total_amount: totalAmount,
      notes: input.notes?.trim() || null,
    })
    .select()
    .single();

  if (error) throw new Error(error.message);

  return {
    id: data.id,
    businessId: data.business_id,
    invoiceNumber: data.invoice_number,
    customerName: data.customer_name,
    issueDate: data.issue_date,
    dueDate: data.due_date || undefined,
    status: data.status,
    items: Array.isArray(data.items) ? data.items : [],
    totalAmount: Number(data.total_amount),
    notes: data.notes || undefined,
  };
}

export async function updateInvoiceStatus(
  id: string,
  status: "unpaid" | "paid" | "overdue"
): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase
    .from("invoices")
    .update({ status })
    .eq("id", id);

  if (error) throw new Error(error.message);
}

export async function deleteInvoice(id: string): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase.from("invoices").delete().eq("id", id);
  if (error) throw new Error(error.message);
}
