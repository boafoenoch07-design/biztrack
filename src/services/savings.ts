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
  const supabase = createClient();

  const { data, error } = await supabase
    .from("savings_goals")
    .insert({
      environment: input.environment,
      name: input.name.trim(),
      target_amount: input.targetAmount,
      current_amount: input.currentAmount,
      deadline: input.deadline || null,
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
  const supabase = createClient();
  const safeAmount = Math.max(0, newAmount);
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
