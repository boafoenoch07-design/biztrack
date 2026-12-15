-- Baseline schema for BizTrack (Personal & Business Finance)
-- Represents the live production tables prior to multi-business migration.

create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  environment text not null check (environment in ('personal', 'business')),
  type text not null check (type in ('income', 'expense', 'transfer')),
  category text not null,
  description text not null,
  amount numeric(14,2) not null check (amount > 0),
  date date not null,
  created_at timestamptz not null default now()
);

create table if not exists public.budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  environment text not null check (environment in ('personal', 'business')),
  category text not null,
  limit_amount numeric(14,2) not null check (limit_amount > 0),
  month text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.savings_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  environment text not null check (environment in ('personal', 'business')),
  name text not null,
  target_amount numeric(14,2) not null check (target_amount > 0),
  current_amount numeric(14,2) not null default 0 check (current_amount >= 0),
  deadline date,
  created_at timestamptz not null default now()
);

create table if not exists public.debts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  environment text not null check (environment in ('personal', 'business')),
  kind text not null check (kind in ('receivable', 'payable', 'loan')),
  counterparty text not null,
  total_amount numeric(14,2) not null check (total_amount > 0),
  paid_amount numeric(14,2) not null default 0 check (paid_amount >= 0),
  due_date date,
  created_at timestamptz not null default now()
);

grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
