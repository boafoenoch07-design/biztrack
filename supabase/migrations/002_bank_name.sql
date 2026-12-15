alter table public.transactions
  add column if not exists bank_name text;
