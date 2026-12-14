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
  const savingsRate = income > 0 ? Math.round(((income - expenses) / income) * 100) : 0;

  return (
    <div className="space-y-3 sm:space-y-4">
      {/* Hero Net Balance Card */}
      <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
              Net Balance ({environment})
            </p>
            <p
              className={
                "mt-1.5 text-3xl font-bold tracking-tight sm:text-4xl " +
                (net >= 0 ? "text-zinc-900" : "text-rose-600")
              }
            >
              {formatCurrency(net)}
            </p>
          </div>
          <span
            className={
              "inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold " +
              (net >= 0
                ? "bg-emerald-50 text-emerald-700"
                : "bg-rose-50 text-rose-700")
            }
          >
            {income > 0
              ? (savingsRate >= 0 ? "+" : "") + savingsRate + "% net margin"
              : "No income yet"}
          </span>
        </div>
      </div>

      {/* 2x2 Mobile / 4-col Desktop KPI Grid */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
              Income
            </span>
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M7 17L17 7M17 7H8M17 7v9" />
              </svg>
            </span>
          </div>
          <p className="mt-2 truncate text-lg font-bold text-emerald-600 sm:text-2xl">
            {formatCurrency(income)}
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
              Expenses
            </span>
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-rose-50 text-rose-600">
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M17 7L7 17M7 17h9M7 17V8" />
              </svg>
            </span>
          </div>
          <p className="mt-2 truncate text-lg font-bold text-rose-600 sm:text-2xl">
            {formatCurrency(expenses)}
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
              Savings
            </span>
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 8c-2.21 0-4 1.343-4 3s1.79 3 4 3 4 1.343 4 3-1.79 3-4 3m0-12V4m0 16v-2" />
              </svg>
            </span>
          </div>
          <p className="mt-2 truncate text-lg font-bold text-blue-600 sm:text-2xl">
            {formatCurrency(savings)}
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
              Debt Owed
            </span>
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </span>
          </div>
          <p className="mt-2 truncate text-lg font-bold text-amber-600 sm:text-2xl">
            {formatCurrency(debtOwed)}
          </p>
        </div>
      </div>
    </div>
  );
}
