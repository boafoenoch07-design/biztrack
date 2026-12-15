import {
  assertIsoDate,
  assertNonEmpty,
  assertNonNegativeAmount,
  assertPositiveAmount,
} from "@/lib/finance";
import { createClient } from "@/lib/supabase/client";
import { Debt, RecordEnvironment, ViewEnvironment } from "@/types/finance";

export interface CreateDebtInput {
  environment: RecordEnvironment;
  kind: "receivable" | "payable" | "loan";
  counterparty: string;
  totalAmount: number;
  paidAmount: number;
  dueDate?: string;
}

export async function getDebts(viewEnv: ViewEnvironment): Promise<Debt[]> {
  const supabase = createClient();

  let query = supabase
    .from("debts")
    .select("*")
    .order("created_at", { ascending: false });

  if (viewEnv !== "combined") {
    query = query.eq("environment", viewEnv);
  }

  const { data, error } = await query;
  if (error) {
    throw new Error(error.message);
  }

  return (data || []).map((row) => ({
    id: row.id,
    environment: row.environment,
    kind: row.kind,
    counterparty: row.counterparty,
    totalAmount: Number(row.total_amount),
    paidAmount: Number(row.paid_amount),
    dueDate: row.due_date || undefined,
  }));
}

export async function createDebt(input: CreateDebtInput): Promise<Debt> {
  const counterparty = assertNonEmpty(input.counterparty, "Counterparty");
  const totalAmount = assertPositiveAmount(input.totalAmount, "Total amount");
  const paidAmount = assertNonNegativeAmount(input.paidAmount, "Paid amount");
  if (paidAmount > totalAmount) {
    throw new Error("Paid amount cannot exceed total amount.");
  }
  const dueDate = input.dueDate ? assertIsoDate(input.dueDate, "Due date") : null;

  const supabase = createClient();
  const { data, error } = await supabase
    .from("debts")
    .insert({
      environment: input.environment,
      kind: input.kind,
      counterparty,
      total_amount: totalAmount,
      paid_amount: paidAmount,
      due_date: dueDate,
    })
    .select()
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return {
    id: data.id,
    environment: data.environment,
    kind: data.kind,
    counterparty: data.counterparty,
    totalAmount: Number(data.total_amount),
    paidAmount: Number(data.paid_amount),
    dueDate: data.due_date || undefined,
  };
}

export async function updateDebtPaidAmount(
  id: string,
  newPaidAmount: number
): Promise<void> {
  const safeAmount = assertNonNegativeAmount(Math.max(0, newPaidAmount), "Paid amount");
  const supabase = createClient();
  const { error } = await supabase
    .from("debts")
    .update({ paid_amount: safeAmount })
    .eq("id", id);

  if (error) {
    throw new Error(error.message);
  }
}

export async function deleteDebt(id: string): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase.from("debts").delete().eq("id", id);
  if (error) {
    throw new Error(error.message);
  }
}
