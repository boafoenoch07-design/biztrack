"use client";

import { formatCurrency } from "@/lib/format";
import { ViewEnvironment } from "@/types/finance";

interface SummaryCardsProps {
  environment: ViewEnvironment;
  income: number;
  expenses: number;
  savings: number;
  debtOwed: number;
}

export default function SummaryCards({
  environment,
  income,
  expenses,
  savings,
  debtOwed,
}: SummaryCardsProps) {
  const net = income - expenses;

  const cards = [
    {
      label: environment === "business" ? "Sales & Income" : "Total Income",
      value: formatCurrency(income),
      accent: "text-emerald-600",
    },
    {
      label: environment === "business" ? "Operating & Stock" : "Total Expenses",
      value: formatCurrency(expenses),
      accent: "text-rose-600",
    },
    {
      label: environment === "business" ? "Net Profit" : "Net Balance",
      value: formatCurrency(net),
      accent: net >= 0 ? "text-zinc-900" : "text-rose-600",
    },
    {
      label: "Total Savings",
      value: formatCurrency(savings),
      accent: "text-blue-600",
    },
    {
      label: "Outstanding Debt",
      value: formatCurrency(debtOwed),
      accent: "text-amber-600",
    },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
      {cards.map((card) => (
        <div
          key={card.label}
          className="rounded-xl border border-zinc-200 bg-white p-5 shadow-xs"
        >
          <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">
            {card.label}
          </p>
          <p className={"mt-2 text-2xl font-bold " + card.accent}>{card.value}</p>
        </div>
      ))}
    </div>
  );
}
