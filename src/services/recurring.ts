import {
  advanceRecurrenceDate,
  assertIsoDate,
  assertNonEmpty,
  assertPositiveAmount,
} from "@/lib/finance";
import { createClient } from "@/lib/supabase/client";
import { createTransaction } from "@/services/transactions";
import {
  PaymentMethod,
  RecordEnvironment,
  RecurrenceFrequency,
  RecurringRule,
  TransactionType,
  ViewEnvironment,
} from "@/types/finance";

export interface CreateRecurringInput {
  environment: RecordEnvironment;
  businessId?: string;
  type: TransactionType;
  paymentMethod: PaymentMethod;
  bankName?: string;
  category: string;
  description: string;
  amount: number;
  frequency: RecurrenceFrequency;
  nextRunDate: string;
}

export async function getRecurringRules(
  viewEnv: ViewEnvironment,
  businessId?: string
): Promise<RecurringRule[]> {
  const supabase = createClient();
  let query = supabase
    .from("recurring_transactions")
    .select("*")
    .order("next_run_date", { ascending: true });

  if (viewEnv !== "combined") {
    query = query.eq("environment", viewEnv);
  }
  if (viewEnv === "business" && businessId) {
    query = query.eq("business_id", businessId);
  }

  const { data, error } = await query;
  if (error) throw new Error(error.message);

  return (data || []).map((row) => ({
    id: row.id,
    environment: row.environment,
    businessId: row.business_id || undefined,
    type: row.type,
    paymentMethod: row.payment_method,
    bankName: row.bank_name || undefined,
    category: row.category,
    description: row.description,
    amount: Number(row.amount),
    frequency: row.frequency,
    nextRunDate: row.next_run_date,
    active: Boolean(row.active),
  }));
}

export async function createRecurringRule(input: CreateRecurringInput): Promise<void> {
  const category = assertNonEmpty(input.category, "Category");
  const description = assertNonEmpty(input.description, "Description");
  const amount = assertPositiveAmount(input.amount, "Amount");
  const nextRunDate = assertIsoDate(input.nextRunDate, "Next run date");
  const bizId = input.environment === "business" ? input.businessId || null : null;
  if (input.environment === "business" && !bizId) {
    throw new Error("Please select a business workspace first.");
  }

  const supabase = createClient();
  const { error } = await supabase.from("recurring_transactions").insert({
    environment: input.environment,
    business_id: bizId,
    type: input.type,
    payment_method: input.paymentMethod,
    bank_name: input.paymentMethod === "bank" ? input.bankName || null : null,
    category,
    description,
    amount,
    frequency: input.frequency,
    next_run_date: nextRunDate,
    active: true,
  });

  if (error) throw new Error(error.message);
}

export async function toggleRecurringRule(id: string, active: boolean): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase
    .from("recurring_transactions")
    .update({ active })
    .eq("id", id);
  if (error) throw new Error(error.message);
}

export async function deleteRecurringRule(id: string): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase.from("recurring_transactions").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

export async function processDueRecurring(
  rules: RecurringRule[],
  todayIso: string
): Promise<number> {
  const due = rules.filter((r) => r.active && r.nextRunDate <= todayIso);
  const supabase = createClient();
  let count = 0;

  for (const rule of due) {
    await createTransaction({
      environment: rule.environment,
      businessId: rule.businessId,
      type: rule.type,
      paymentMethod: rule.paymentMethod,
      bankName: rule.bankName,
      category: rule.category,
      description: rule.description + " (Recurring)",
      amount: rule.amount,
      date: rule.nextRunDate,
    });
    const nextDate = advanceRecurrenceDate(rule.nextRunDate, rule.frequency);
    await supabase
      .from("recurring_transactions")
      .update({ next_run_date: nextDate })
      .eq("id", rule.id);
    count += 1;
  }

  return count;
}
