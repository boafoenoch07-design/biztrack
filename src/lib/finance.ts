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

export function calculateInventorySummary(
  items: { quantity: number; unitCost: number; sellingPrice: number; lowStockThreshold: number }[]
) {
  const totalItems = items.length;
  const totalUnits = roundMoney(items.reduce((s, i) => s + i.quantity, 0));
  const totalCostValue = roundMoney(
    items.reduce((s, i) => s + i.quantity * i.unitCost, 0)
  );
  const totalRetailValue = roundMoney(
    items.reduce((s, i) => s + i.quantity * i.sellingPrice, 0)
  );
  const lowStockCount = items.filter((i) => i.quantity <= i.lowStockThreshold).length;

  return {
    totalItems,
    totalUnits,
    totalCostValue,
    totalRetailValue,
    lowStockCount,
  };
}

export function calculateInvoiceTotal(
  items: { quantity: number; unitPrice: number }[]
): number {
  return roundMoney(
    items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0)
  );
}

export function advanceRecurrenceDate(
  isoDate: string,
  frequency: "weekly" | "monthly" | "yearly"
): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (frequency === "weekly") dt.setUTCDate(dt.getUTCDate() + 7);
  if (frequency === "monthly") dt.setUTCMonth(dt.getUTCMonth() + 1);
  if (frequency === "yearly") dt.setUTCFullYear(dt.getUTCFullYear() + 1);
  return dt.toISOString().slice(0, 10);
}

export interface FinancialInsight {
  id: string;
  level: "good" | "warning" | "info";
  title: string;
  detail: string;
  href: string;
}

export function generateFinancialInsights(params: {
  transactions: Transaction[];
  debts: Debt[];
  lowStockCount?: number;
  unpaidInvoicesCount?: number;
}): FinancialInsight[] {
  const insights: FinancialInsight[] = [];
  const { transactions, debts, lowStockCount = 0, unpaidInvoicesCount = 0 } = params;

  const income = roundMoney(
    transactions.filter((t) => t.type === "income").reduce((s, t) => s + t.amount, 0)
  );
  const expenses = roundMoney(
    transactions.filter((t) => t.type === "expense").reduce((s, t) => s + t.amount, 0)
  );

  if (income > 0 && expenses > income) {
    insights.push({
      id: "overspend",
      level: "warning",
      title: "Expenses exceed income",
      detail: "Your recorded expenses are higher than income in this view.",
      href: "/reports",
    });
  } else if (income > 0) {
    const margin = Math.round(((income - expenses) / income) * 100);
    insights.push({
      id: "margin",
      level: "good",
      title: margin + "% net margin",
      detail: "Income is ahead of expenses. Consider moving surplus into Savings.",
      href: "/savings",
    });
  }

  const byCat: Record<string, number> = {};
  transactions
    .filter((t) => t.type === "expense")
    .forEach((t) => {
      byCat[t.category] = (byCat[t.category] || 0) + t.amount;
    });
  const topCat = Object.entries(byCat).sort((a, b) => b[1] - a[1])[0];
  if (topCat && expenses > 0) {
    const share = Math.round((topCat[1] / expenses) * 100);
    insights.push({
      id: "top-category",
      level: "info",
      title: "Top expense: " + topCat[0] + " (" + share + "%)",
      detail: topCat[0] + " accounts for the largest share of your spending.",
      href: "/reports",
    });
  }

  if (lowStockCount > 0) {
    insights.push({
      id: "low-stock",
      level: "warning",
      title: lowStockCount + " item(s) low on stock",
      detail: "Restock items that dropped to or below their alert threshold.",
      href: "/inventory",
    });
  }

  if (unpaidInvoicesCount > 0) {
    insights.push({
      id: "unpaid-invoices",
      level: "info",
      title: unpaidInvoicesCount + " unpaid invoice(s)",
      detail: "Follow up on pending customer invoices and mark them paid once settled.",
      href: "/invoices",
    });
  }

  const openDebts = debts.filter((d) => d.totalAmount > d.paidAmount).length;
  if (openDebts > 0 && insights.length < 4) {
    insights.push({
      id: "open-debts",
      level: "info",
      title: openDebts + " active debt/receivable record(s)",
      detail: "Review balances and upcoming due dates.",
      href: "/debts",
    });
  }

  return insights.slice(0, 4);
}
