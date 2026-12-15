export type RecordEnvironment = "personal" | "business";
export type ViewEnvironment = RecordEnvironment | "combined";
export type TransactionType = "income" | "expense" | "transfer";
export type PaymentMethod = "cash" | "bank" | "mtn_momo" | "telecel_cash" | "at_money";
export type BusinessRole = "owner" | "admin" | "manager" | "staff" | "viewer";

export interface BusinessWorkspace {
  id: string;
  name: string;
  role: BusinessRole;
  legacyWorkspace: boolean;
}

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
  businessId?: string;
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
  businessId?: string;
  category: string;
  limit: number;
  spent: number;
  month: string;
}

export interface SavingsGoal {
  id: string;
  environment: RecordEnvironment;
  businessId?: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  deadline?: string;
}

export interface Debt {
  id: string;
  environment: RecordEnvironment;
  businessId?: string;
  kind: "receivable" | "payable" | "loan";
  counterparty: string;
  totalAmount: number;
  paidAmount: number;
  dueDate?: string;
}

export interface InventoryItem {
  id: string;
  businessId: string;
  name: string;
  sku?: string;
  category: string;
  quantity: number;
  unitCost: number;
  sellingPrice: number;
  lowStockThreshold: number;
}

export interface BusinessContact {
  id: string;
  businessId: string;
  kind: "customer" | "supplier";
  name: string;
  phone?: string;
  email?: string;
  notes?: string;
}

export interface InvoiceLineItem {
  description: string;
  quantity: number;
  unitPrice: number;
}

export interface Invoice {
  id: string;
  businessId: string;
  invoiceNumber: string;
  customerName: string;
  issueDate: string;
  dueDate?: string;
  status: "unpaid" | "paid" | "overdue";
  items: InvoiceLineItem[];
  totalAmount: number;
  notes?: string;
}

export type RecurrenceFrequency = "weekly" | "monthly" | "yearly";

export interface RecurringRule {
  id: string;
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
  active: boolean;
}
