import { Budget, Debt, SavingsGoal, Transaction } from "@/types/finance";

export const mockTransactions: Transaction[] = [
  {
    id: "t1",
    environment: "personal",
    type: "income",
    category: "Salary",
    description: "Monthly take-home pay",
    amount: 5500,
    date: "2026-12-01",
  },
  {
    id: "t2",
    environment: "personal",
    type: "expense",
    category: "Groceries",
    description: "Weekly food & household items",
    amount: 680,
    date: "2026-12-05",
  },
  {
    id: "t3",
    environment: "personal",
    type: "expense",
    category: "Utilities",
    description: "Electricity & internet",
    amount: 420,
    date: "2026-12-08",
  },
  {
    id: "t4",
    environment: "business",
    type: "income",
    category: "Sales",
    description: "Retail & client orders",
    amount: 14200,
    date: "2026-12-04",
  },
  {
    id: "t5",
    environment: "business",
    type: "expense",
    category: "Stock",
    description: "Inventory restock",
    amount: 6400,
    date: "2026-12-06",
  },
  {
    id: "t6",
    environment: "business",
    type: "expense",
    category: "Operations",
    description: "Shop rent & delivery",
    amount: 2100,
    date: "2026-12-09",
  },
];

export const mockBudgets: Budget[] = [
  { id: "b1", environment: "personal", category: "Groceries", limit: 1200, spent: 680, month: "2026-12" },
  { id: "b2", environment: "personal", category: "Utilities", limit: 600, spent: 420, month: "2026-12" },
  { id: "b3", environment: "business", category: "Stock", limit: 8000, spent: 6400, month: "2026-12" },
  { id: "b4", environment: "business", category: "Operations", limit: 3000, spent: 2100, month: "2026-12" },
];

export const mockSavings: SavingsGoal[] = [
  { id: "s1", environment: "personal", name: "Emergency Fund", targetAmount: 10000, currentAmount: 4200 },
  { id: "s2", environment: "business", name: "Equipment Reserve", targetAmount: 15000, currentAmount: 6500 },
];

export const mockDebts: Debt[] = [
  { id: "d1", environment: "personal", kind: "loan", counterparty: "Personal Loan", totalAmount: 3000, paidAmount: 1200 },
  { id: "d2", environment: "business", kind: "payable", counterparty: "Wholesale Supplier", totalAmount: 4500, paidAmount: 2000 },
  { id: "d3", environment: "business", kind: "receivable", counterparty: "Client Invoice #104", totalAmount: 2800, paidAmount: 1000 },
];
