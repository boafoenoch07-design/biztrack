export type RecordEnvironment = "personal" | "business";
export type ViewEnvironment = RecordEnvironment | "combined";
export type TransactionType = "income" | "expense" | "transfer";

export interface Transaction {
  id: string;
  environment: RecordEnvironment;
  type: TransactionType;
  category: string;
  description: string;
  amount: number;
  date: string;
}

export interface Budget {
  id: string;
  environment: RecordEnvironment;
  category: string;
  limit: number;
  spent: number;
  month: string;
}

export interface SavingsGoal {
  id: string;
  environment: RecordEnvironment;
  name: string;
  targetAmount: number;
  currentAmount: number;
  deadline?: string;
}

export interface Debt {
  id: string;
  environment: RecordEnvironment;
  kind: "receivable" | "payable" | "loan";
  counterparty: string;
  totalAmount: number;
  paidAmount: number;
  dueDate?: string;
}
