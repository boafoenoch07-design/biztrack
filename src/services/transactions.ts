import { assertIsoDate, assertNonEmpty, assertPositiveAmount } from "@/lib/finance";
import { createClient } from "@/lib/supabase/client";
import {
  PaymentMethod,
  RecordEnvironment,
  Transaction,
  TransactionType,
  ViewEnvironment,
} from "@/types/finance";

export interface CreateTransactionInput {
  environment: RecordEnvironment;
  type: TransactionType;
  category: string;
  description: string;
  amount: number;
  date: string;
  paymentMethod?: PaymentMethod;
  bankName?: string;
}

const VALID_CHANNELS: PaymentMethod[] = [
  "cash",
  "bank",
  "mtn_momo",
  "telecel_cash",
  "at_money",
];

function normalizePaymentMethod(v: unknown): PaymentMethod {
  return typeof v === "string" && VALID_CHANNELS.includes(v as PaymentMethod)
    ? (v as PaymentMethod)
    : "cash";
}

function normalizeBankName(method: PaymentMethod, bankName?: string | null): string | undefined {
  if (method !== "bank") return undefined;
  const trimmed = typeof bankName === "string" ? bankName.trim() : "";
  return trimmed || undefined;
}

export async function getTransactions(viewEnv: ViewEnvironment): Promise<Transaction[]> {
  const supabase = createClient();

  let query = supabase
    .from("transactions")
    .select("*")
    .order("date", { ascending: false })
    .order("created_at", { ascending: false });

  if (viewEnv !== "combined") {
    query = query.eq("environment", viewEnv);
  }

  const { data, error } = await query;
  if (error) {
    throw new Error(error.message);
  }

  return (data || []).map((row) => {
    const pm = normalizePaymentMethod(row.payment_method);
    return {
      id: row.id,
      environment: row.environment,
      type: row.type,
      category: row.category,
      description: row.description,
      amount: Number(row.amount),
      date: row.date,
      paymentMethod: pm,
      bankName: normalizeBankName(pm, row.bank_name),
    };
  });
}

export async function createTransaction(input: CreateTransactionInput): Promise<Transaction> {
  const category = assertNonEmpty(input.category, "Category");
  const description = assertNonEmpty(input.description, "Description");
  const amount = assertPositiveAmount(input.amount, "Transaction amount");
  const date = assertIsoDate(input.date, "Transaction date");
  const paymentMethod = normalizePaymentMethod(input.paymentMethod);
  const bankName = normalizeBankName(paymentMethod, input.bankName);

  const supabase = createClient();
  const { data, error } = await supabase
    .from("transactions")
    .insert({
      environment: input.environment,
      type: input.type,
      category,
      description,
      amount,
      date,
      payment_method: paymentMethod,
      bank_name: bankName ?? null,
    })
    .select()
    .single();

  if (error) {
    throw new Error(error.message);
  }

  const pm = normalizePaymentMethod(data.payment_method);
  return {
    id: data.id,
    environment: data.environment,
    type: data.type,
    category: data.category,
    description: data.description,
    amount: Number(data.amount),
    date: data.date,
    paymentMethod: pm,
    bankName: normalizeBankName(pm, data.bank_name),
  };
}

export async function updateTransaction(
  id: string,
  input: CreateTransactionInput
): Promise<Transaction> {
  const category = assertNonEmpty(input.category, "Category");
  const description = assertNonEmpty(input.description, "Description");
  const amount = assertPositiveAmount(input.amount, "Transaction amount");
  const date = assertIsoDate(input.date, "Transaction date");
  const paymentMethod = normalizePaymentMethod(input.paymentMethod);
  const bankName = normalizeBankName(paymentMethod, input.bankName);

  const supabase = createClient();
  const { data, error } = await supabase
    .from("transactions")
    .update({
      environment: input.environment,
      type: input.type,
      category,
      description,
      amount,
      date,
      payment_method: paymentMethod,
      bank_name: bankName ?? null,
    })
    .eq("id", id)
    .select()
    .single();

  if (error) {
    throw new Error(error.message);
  }

  const pm = normalizePaymentMethod(data.payment_method);
  return {
    id: data.id,
    environment: data.environment,
    type: data.type,
    category: data.category,
    description: data.description,
    amount: Number(data.amount),
    date: data.date,
    paymentMethod: pm,
    bankName: normalizeBankName(pm, data.bank_name),
  };
}

export async function deleteTransaction(id: string): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase.from("transactions").delete().eq("id", id);
  if (error) {
    throw new Error(error.message);
  }
}
