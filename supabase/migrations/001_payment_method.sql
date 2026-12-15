alter table public.transactions
  add column if not exists payment_method text not null default 'cash'
  check (payment_method in ('cash', 'bank', 'mtn_momo', 'telecel_cash', 'at_money'));
