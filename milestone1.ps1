# 1. Create vitest.config.ts
@'
import path from "path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
});
'@ | Set-Content -Path "vitest.config.ts" -Encoding UTF8

# 2. Add "test": "vitest run" to package.json
node -e '
const fs = require("fs");
const pkg = JSON.parse(fs.readFileSync("package.json", "utf8"));
pkg.scripts = pkg.scripts || {};
pkg.scripts.test = "vitest run";
fs.writeFileSync("package.json", JSON.stringify(pkg, null, 2) + "\n", "utf8");
'

# 3. Create src/lib/finance.ts (centralized rounding, totals, and validation)
@'
import { Debt, RecordEnvironment, SavingsGoal, Transaction } from "@/types/finance";

export function roundMoney(value: number): number {
  if (!Number.isFinite(value)) {
    throw new Error("Amount must be a valid finite number.");
  }
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function assertPositiveAmount(value: number, label = "Amount"): number {
  const rounded = roundMoney(value);
  if (rounded <= 0) {
    throw new Error(label + " must be greater than zero.");
  }
  return rounded;
}

export function assertNonNegativeAmount(value: number, label = "Amount"): number {
  const rounded = roundMoney(value);
  if (rounded < 0) {
    throw new Error(label + " cannot be negative.");
  }
  return rounded;
}

export function assertNonEmpty(value: string, label: string): string {
  const trimmed = value.trim();
  if (!trimmed) {
    throw new Error(label + " is required.");
  }
  return trimmed;
}

export function assertIsoDate(value: string, label = "Date"): string {
  const trimmed = value.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    throw new Error(label + " must be in YYYY-MM-DD format.");
  }
  return trimmed;
}

export function assertMonth(value: string): string {
  const trimmed = value.trim();
  if (!/^\d{4}-\d{2}$/.test(trimmed)) {
    throw new Error("Month must be in YYYY-MM format.");
  }
  return trimmed;
}

export function calculateTotals(
  transactions: Transaction[],
  savings: SavingsGoal[],
  debts: Debt[]
) {
  const income = roundMoney(
    transactions
      .filter((t) => t.type === "income")
      .reduce((sum, t) => sum + t.amount, 0)
  );
  const expenses = roundMoney(
    transactions
      .filter((t) => t.type === "expense")
      .reduce((sum, t) => sum + t.amount, 0)
  );
  const netBalance = roundMoney(income - expenses);
  const totalSavings = roundMoney(
    savings.reduce((sum, s) => sum + s.currentAmount, 0)
  );
  const debtOwed = roundMoney(
    debts
      .filter((d) => d.kind !== "receivable")
      .reduce((sum, d) => sum + Math.max(0, d.totalAmount - d.paidAmount), 0)
  );
  const receivables = roundMoney(
    debts
      .filter((d) => d.kind === "receivable")
      .reduce((sum, d) => sum + Math.max(0, d.totalAmount - d.paidAmount), 0)
  );

  return {
    income,
    expenses,
    netBalance,
    savings: totalSavings,
    debtOwed,
    receivables,
  };
}

export function calculateBudgetUsage(
  budget: {
    environment: RecordEnvironment;
    category: string;
    limitAmount: number;
    month: string;
  },
  transactions: Transaction[]
) {
  const spent = roundMoney(
    transactions
      .filter(
        (tx) =>
          tx.environment === budget.environment &&
          tx.type === "expense" &&
          tx.category.toLowerCase() === budget.category.toLowerCase() &&
          tx.date.startsWith(budget.month)
      )
      .reduce((sum, tx) => sum + tx.amount, 0)
  );
  const remaining = roundMoney(budget.limitAmount - spent);
  const percent =
    budget.limitAmount > 0
      ? Math.min(100, Math.round((spent / budget.limitAmount) * 100))
      : 0;

  return {
    spent,
    remaining,
    percent,
    isOver: spent > budget.limitAmount,
  };
}

export function calculateDebtRemaining(debt: Pick<Debt, "totalAmount" | "paidAmount">): number {
  return roundMoney(Math.max(0, debt.totalAmount - debt.paidAmount));
}
'@ | Set-Content -Path "src/lib/finance.ts" -Encoding UTF8

# 4. Create src/lib/finance.test.ts
@'
import { describe, expect, it } from "vitest";
import {
  assertIsoDate,
  assertMonth,
  assertNonEmpty,
  assertPositiveAmount,
  calculateBudgetUsage,
  calculateDebtRemaining,
  calculateTotals,
  roundMoney,
} from "./finance";
import { Debt, SavingsGoal, Transaction } from "@/types/finance";

describe("finance calculations and validation", () => {
  it("rounds floating-point totals accurately", () => {
    expect(roundMoney(0.1 + 0.2)).toBe(0.3);
    expect(roundMoney(19.999)).toBe(20);
  });

  it("rejects invalid amounts, dates, months, and empty text", () => {
    expect(() => assertPositiveAmount(0)).toThrow();
    expect(() => assertPositiveAmount(-5)).toThrow();
    expect(() => assertPositiveAmount(Number.NaN)).toThrow();
    expect(() => assertNonEmpty("   ", "Category")).toThrow();
    expect(() => assertIsoDate("15/12/2026")).toThrow();
    expect(() => assertMonth("2026-1")).toThrow();
    expect(assertIsoDate("2026-12-15")).toBe("2026-12-15");
    expect(assertMonth("2026-12")).toBe("2026-12");
  });

  it("calculates income, expenses, net balance, savings, and debt totals", () => {
    const txs: Transaction[] = [
      { id: "1", environment: "business", type: "income", category: "Sales", description: "Order 1", amount: 1000.1, date: "2026-12-01" },
      { id: "2", environment: "business", type: "expense", category: "Stock", description: "Goods", amount: 350.2, date: "2026-12-02" },
      { id: "3", environment: "personal", type: "transfer", category: "Savings", description: "Move", amount: 200, date: "2026-12-03" },
    ];
    const savings: SavingsGoal[] = [
      { id: "s1", environment: "personal", name: "Emergency", targetAmount: 5000, currentAmount: 1200.55 },
    ];
    const debts: Debt[] = [
      { id: "d1", environment: "business", kind: "payable", counterparty: "Supplier A", totalAmount: 500, paidAmount: 150 },
      { id: "d2", environment: "business", kind: "receivable", counterparty: "Client B", totalAmount: 800, paidAmount: 200 },
    ];

    const totals = calculateTotals(txs, savings, debts);
    expect(totals).toEqual({
      income: 1000.1,
      expenses: 350.2,
      netBalance: 649.9,
      savings: 1200.55,
      debtOwed: 350,
      receivables: 600,
    });
  });

  it("calculates budget usage accurately and isolates environments", () => {
    const txs: Transaction[] = [
      { id: "1", environment: "personal", type: "expense", category: "Food", description: "Lunch", amount: 120, date: "2026-12-05" },
      { id: "2", environment: "business", type: "expense", category: "Food", description: "Team meal", amount: 500, date: "2026-12-06" },
    ];
    const usage = calculateBudgetUsage(
      { environment: "personal", category: "Food", limitAmount: 100, month: "2026-12" },
      txs
    );
    expect(usage).toEqual({
      spent: 120,
      remaining: -20,
      percent: 100,
      isOver: true,
    });
  });

  it("never returns negative remaining debt", () => {
    expect(calculateDebtRemaining({ totalAmount: 300, paidAmount: 350 })).toBe(0);
    expect(calculateDebtRemaining({ totalAmount: 300, paidAmount: 125.25 })).toBe(174.75);
  });
});
'@ | Set-Content -Path "src/lib/finance.test.ts" -Encoding UTF8

# 5. Update services with input validation and rounding
@'
import { assertIsoDate, assertNonEmpty, assertPositiveAmount } from "@/lib/finance";
import { createClient } from "@/lib/supabase/client";
import { RecordEnvironment, Transaction, TransactionType, ViewEnvironment } from "@/types/finance";

export interface CreateTransactionInput {
  environment: RecordEnvironment;
  type: TransactionType;
  category: string;
  description: string;
  amount: number;
  date: string;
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

  return (data || []).map((row) => ({
    id: row.id,
    environment: row.environment,
    type: row.type,
    category: row.category,
    description: row.description,
    amount: Number(row.amount),
    date: row.date,
  }));
}

export async function createTransaction(input: CreateTransactionInput): Promise<Transaction> {
  const category = assertNonEmpty(input.category, "Category");
  const description = assertNonEmpty(input.description, "Description");
  const amount = assertPositiveAmount(input.amount, "Transaction amount");
  const date = assertIsoDate(input.date, "Transaction date");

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
    })
    .select()
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return {
    id: data.id,
    environment: data.environment,
    type: data.type,
    category: data.category,
    description: data.description,
    amount: Number(data.amount),
    date: data.date,
  };
}

export async function deleteTransaction(id: string): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase.from("transactions").delete().eq("id", id);
  if (error) {
    throw new Error(error.message);
  }
}
'@ | Set-Content -Path "src/services/transactions.ts" -Encoding UTF8

@'
import { assertMonth, assertNonEmpty, assertPositiveAmount } from "@/lib/finance";
import { createClient } from "@/lib/supabase/client";
import { RecordEnvironment, ViewEnvironment } from "@/types/finance";

export interface BudgetRow {
  id: string;
  environment: RecordEnvironment;
  category: string;
  limitAmount: number;
  month: string;
}

export interface CreateBudgetInput {
  environment: RecordEnvironment;
  category: string;
  limitAmount: number;
  month: string;
}

export async function getBudgets(
  viewEnv: ViewEnvironment,
  month?: string
): Promise<BudgetRow[]> {
  const supabase = createClient();

  let query = supabase
    .from("budgets")
    .select("*")
    .order("created_at", { ascending: false });

  if (viewEnv !== "combined") {
    query = query.eq("environment", viewEnv);
  }
  if (month) {
    query = query.eq("month", month);
  }

  const { data, error } = await query;
  if (error) {
    throw new Error(error.message);
  }

  return (data || []).map((row) => ({
    id: row.id,
    environment: row.environment,
    category: row.category,
    limitAmount: Number(row.limit_amount),
    month: row.month,
  }));
}

export async function createBudget(input: CreateBudgetInput): Promise<BudgetRow> {
  const category = assertNonEmpty(input.category, "Category");
  const limitAmount = assertPositiveAmount(input.limitAmount, "Budget limit");
  const month = assertMonth(input.month);

  const supabase = createClient();
  const { data, error } = await supabase
    .from("budgets")
    .insert({
      environment: input.environment,
      category,
      limit_amount: limitAmount,
      month,
    })
    .select()
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return {
    id: data.id,
    environment: data.environment,
    category: data.category,
    limitAmount: Number(data.limit_amount),
    month: data.month,
  };
}

export async function deleteBudget(id: string): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase.from("budgets").delete().eq("id", id);
  if (error) {
    throw new Error(error.message);
  }
}
'@ | Set-Content -Path "src/services/budgets.ts" -Encoding UTF8

@'
import {
  assertIsoDate,
  assertNonEmpty,
  assertNonNegativeAmount,
  assertPositiveAmount,
} from "@/lib/finance";
import { createClient } from "@/lib/supabase/client";
import { RecordEnvironment, SavingsGoal, ViewEnvironment } from "@/types/finance";

export interface CreateSavingsGoalInput {
  environment: RecordEnvironment;
  name: string;
  targetAmount: number;
  currentAmount: number;
  deadline?: string;
}

export async function getSavingsGoals(viewEnv: ViewEnvironment): Promise<SavingsGoal[]> {
  const supabase = createClient();

  let query = supabase
    .from("savings_goals")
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
    name: row.name,
    targetAmount: Number(row.target_amount),
    currentAmount: Number(row.current_amount),
    deadline: row.deadline || undefined,
  }));
}

export async function createSavingsGoal(
  input: CreateSavingsGoalInput
): Promise<SavingsGoal> {
  const name = assertNonEmpty(input.name, "Goal name");
  const targetAmount = assertPositiveAmount(input.targetAmount, "Target amount");
  const currentAmount = assertNonNegativeAmount(input.currentAmount, "Current amount");
  const deadline = input.deadline ? assertIsoDate(input.deadline, "Deadline") : null;

  const supabase = createClient();
  const { data, error } = await supabase
    .from("savings_goals")
    .insert({
      environment: input.environment,
      name,
      target_amount: targetAmount,
      current_amount: currentAmount,
      deadline,
    })
    .select()
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return {
    id: data.id,
    environment: data.environment,
    name: data.name,
    targetAmount: Number(data.target_amount),
    currentAmount: Number(data.current_amount),
    deadline: data.deadline || undefined,
  };
}

export async function updateSavingsAmount(id: string, newAmount: number): Promise<void> {
  const safeAmount = assertNonNegativeAmount(Math.max(0, newAmount), "Savings amount");
  const supabase = createClient();
  const { error } = await supabase
    .from("savings_goals")
    .update({ current_amount: safeAmount })
    .eq("id", id);

  if (error) {
    throw new Error(error.message);
  }
}

export async function deleteSavingsGoal(id: string): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase.from("savings_goals").delete().eq("id", id);
  if (error) {
    throw new Error(error.message);
  }
}
'@ | Set-Content -Path "src/services/savings.ts" -Encoding UTF8

@'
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
'@ | Set-Content -Path "src/services/debts.ts" -Encoding UTF8

# 6. Track baseline schema in supabase/migrations/000_baseline.sql
New-Item -ItemType Directory -Force -Path "supabase/migrations" | Out-Null
@'
-- Baseline schema for BizTrack (Personal & Business Finance)
-- Represents the live production tables prior to multi-business migration.

create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  environment text not null check (environment in ('personal', 'business')),
  type text not null check (type in ('income', 'expense', 'transfer')),
  category text not null,
  description text not null,
  amount numeric(14,2) not null check (amount > 0),
  date date not null,
  created_at timestamptz not null default now()
);

create table if not exists public.budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  environment text not null check (environment in ('personal', 'business')),
  category text not null,
  limit_amount numeric(14,2) not null check (limit_amount > 0),
  month text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.savings_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  environment text not null check (environment in ('personal', 'business')),
  name text not null,
  target_amount numeric(14,2) not null check (target_amount > 0),
  current_amount numeric(14,2) not null default 0 check (current_amount >= 0),
  deadline date,
  created_at timestamptz not null default now()
);

create table if not exists public.debts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  environment text not null check (environment in ('personal', 'business')),
  kind text not null check (kind in ('receivable', 'payable', 'loan')),
  counterparty text not null,
  total_amount numeric(14,2) not null check (total_amount > 0),
  paid_amount numeric(14,2) not null default 0 check (paid_amount >= 0),
  due_date date,
  created_at timestamptz not null default now()
);

grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
'@ | Set-Content -Path "supabase/migrations/000_baseline.sql" -Encoding UTF8

Remove-Item milestone1.ps1 -ErrorAction SilentlyContinue
npm test
npm run build.