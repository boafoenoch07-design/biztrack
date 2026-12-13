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
  const supabase = createClient();

  const { data, error } = await supabase
    .from("budgets")
    .insert({
      environment: input.environment,
      category: input.category.trim(),
      limit_amount: input.limitAmount,
      month: input.month,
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
