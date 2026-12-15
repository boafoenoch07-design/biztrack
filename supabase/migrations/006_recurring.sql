create table if not exists public.recurring_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  environment text not null check (environment in ('personal', 'business')),
  business_id uuid references public.businesses(id) on delete cascade,
  type text not null check (type in ('income', 'expense', 'transfer')),
  payment_method text not null default 'cash'
    check (payment_method in ('cash', 'bank', 'mtn_momo', 'telecel_cash', 'at_money')),
  bank_name text,
  category text not null,
  description text not null,
  amount numeric(14,2) not null check (amount > 0),
  frequency text not null check (frequency in ('weekly', 'monthly', 'yearly')),
  next_run_date date not null,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  constraint recurring_env_biz_check check (
    (environment = 'personal' and business_id is null)
    or (environment = 'business' and business_id is not null)
  )
);

alter table public.recurring_transactions enable row level security;

create policy "Recurring select authorized"
on public.recurring_transactions for select to authenticated
using (
  (environment = 'personal' and user_id = (select auth.uid()) and business_id is null)
  or (environment = 'business' and public.is_business_member(business_id))
);

create policy "Recurring insert authorized"
on public.recurring_transactions for insert to authenticated
with check (
  user_id = (select auth.uid())
  and (
    (environment = 'personal' and business_id is null)
    or (environment = 'business' and public.has_business_role(business_id, array['owner','admin','manager','staff']))
  )
);

create policy "Recurring update authorized"
on public.recurring_transactions for update to authenticated
using (
  (environment = 'personal' and user_id = (select auth.uid()) and business_id is null)
  or (environment = 'business' and public.has_business_role(business_id, array['owner','admin','manager','staff']))
);

create policy "Recurring delete authorized"
on public.recurring_transactions for delete to authenticated
using (
  (environment = 'personal' and user_id = (select auth.uid()) and business_id is null)
  or (environment = 'business' and public.has_business_role(business_id, array['owner','admin','manager']))
);

grant select, insert, update, delete on public.recurring_transactions to authenticated;
