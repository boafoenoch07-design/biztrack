export type RecordEnvironment = "personal" | "business";
export type ViewEnvironment = RecordEnvironment | "combined";
export type TransactionType = "income" | "expense" | "transfer";
export type PaymentMethod = "cash" | "bank" | "mtn_momo" | "telecel_cash" | "at_money";

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  cash: "Cash",
  bank: "Bank Transfer",
  mtn_momo: "MTN MoMo",
  telecel_cash: "Telecel Cash",
  at_money: "AT Money",
};

export const GHANA_BANKS = [
  "GCB Bank",
  "Ecobank Ghana",
  "Absa Bank Ghana",
  "Stanbic Bank Ghana",
  "Fidelity Bank Ghana",
  "CalBank",
  "Zenith Bank Ghana",
  "Access Bank Ghana",
  "Consolidated Bank Ghana (CBG)",
  "Standard Chartered Ghana",
  "Republic Bank Ghana",
  "UMB",
  "First National Bank Ghana",
  "Other",
] as const;

export interface Transaction {
  id: string;
  environment: RecordEnvironment;
  type: TransactionType;
  category: string;
  description: string;
  amount: number;
  date: string;
  paymentMethod?: PaymentMethod;
  bankName?: string;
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
