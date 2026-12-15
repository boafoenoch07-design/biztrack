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

import { formatCurrency, formatDisplayDate } from "./format";

describe("currency and date formatting", () => {
  it("formats GHS and USD currencies accurately", () => {
    expect(formatCurrency(1250.5, "GHS")).toBe("GH\u20B51,250.50");
    expect(formatCurrency(-40, "GHS")).toBe("-GH\u20B540.00");
    expect(formatCurrency(99.95, "USD")).toBe("$99.95");
  });

  it("formats ISO dates according to user date preference", () => {
    expect(formatDisplayDate("2026-12-15", "DMY")).toBe("15/12/2026");
    expect(formatDisplayDate("2026-12-15", "MDY")).toBe("12/15/2026");
    expect(formatDisplayDate("2026-12-15", "YMD")).toBe("2026-12-15");
  });
});

import { calculateInventorySummary } from "./finance";

describe("inventory summary calculations", () => {
  it("calculates stock value, units, and low-stock count accurately", () => {
    const summary = calculateInventorySummary([
      { quantity: 10, unitCost: 25.5, sellingPrice: 40, lowStockThreshold: 5 },
      { quantity: 3, unitCost: 12, sellingPrice: 20, lowStockThreshold: 5 },
    ]);
    expect(summary).toEqual({
      totalItems: 2,
      totalUnits: 13,
      totalCostValue: 291,
      totalRetailValue: 460,
      lowStockCount: 1,
    });
  });
});

import { calculateInvoiceTotal } from "./finance";

describe("invoice total calculations", () => {
  it("calculates line item totals with accurate rounding", () => {
    const total = calculateInvoiceTotal([
      { quantity: 2, unitPrice: 19.99 },
      { quantity: 3, unitPrice: 10.1 },
    ]);
    expect(total).toBe(70.28);
  });
});

import { advanceRecurrenceDate } from "./finance";

describe("recurring date advancement", () => {
  it("advances weekly, monthly, and yearly dates cleanly", () => {
    expect(advanceRecurrenceDate("2026-12-15", "weekly")).toBe("2026-12-22");
    expect(advanceRecurrenceDate("2026-12-15", "monthly")).toBe("2027-01-15");
    expect(advanceRecurrenceDate("2026-12-15", "yearly")).toBe("2027-12-15");
  });
});

import { generateFinancialInsights } from "./finance";

describe("smart financial insights", () => {
  it("flags overspending, top expense category, and low stock", () => {
    const insights = generateFinancialInsights({
      transactions: [
        { id: "1", environment: "business", type: "income", category: "Sales", description: "Day 1", amount: 200, date: "2026-12-10" },
        { id: "2", environment: "business", type: "expense", category: "Stock", description: "Restock", amount: 300, date: "2026-12-11" },
      ],
      debts: [],
      lowStockCount: 2,
      unpaidInvoicesCount: 1,
    });
    expect(insights.some((i) => i.id === "overspend")).toBe(true);
    expect(insights.some((i) => i.id === "low-stock")).toBe(true);
    expect(insights.some((i) => i.id === "unpaid-invoices")).toBe(true);
  });
});
