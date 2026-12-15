create table if not exists public.business_contacts (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete restrict,
  kind text not null check (kind in ('customer', 'supplier')),
  name text not null,
  phone text,
  email text,
  notes text,
  created_at timestamptz not null default now()
);

create index if not exists business_contacts_business_idx
on public.business_contacts(business_id, kind, name);

alter table public.business_contacts enable row level security;

create policy "Contacts select authorized"
on public.business_contacts for select to authenticated
using (public.is_business_member(business_id));

create policy "Contacts insert authorized"
on public.business_contacts for insert to authenticated
with check (
  user_id = (select auth.uid())
  and public.has_business_role(business_id, array['owner','admin','manager','staff'])
);

create policy "Contacts delete authorized"
on public.business_contacts for delete to authenticated
using (public.has_business_role(business_id, array['owner','admin','manager']));

create table if not exists public.invoices (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete restrict,
  invoice_number text not null,
  customer_name text not null,
  issue_date date not null,
  due_date date,
  status text not null default 'unpaid' check (status in ('unpaid', 'paid', 'overdue')),
  items jsonb not null default '[]'::jsonb,
  total_amount numeric(14,2) not null check (total_amount > 0),
  notes text,
  created_at timestamptz not null default now()
);

create index if not exists invoices_business_idx
on public.invoices(business_id, issue_date desc);

alter table public.invoices enable row level security;

create policy "Invoices select authorized"
on public.invoices for select to authenticated
using (public.is_business_member(business_id));

create policy "Invoices insert authorized"
on public.invoices for insert to authenticated
with check (
  user_id = (select auth.uid())
  and public.has_business_role(business_id, array['owner','admin','manager','staff'])
);

create policy "Invoices update authorized"
on public.invoices for update to authenticated
using (public.has_business_role(business_id, array['owner','admin','manager','staff']))
with check (public.has_business_role(business_id, array['owner','admin','manager','staff']));

create policy "Invoices delete authorized"
on public.invoices for delete to authenticated
using (public.has_business_role(business_id, array['owner','admin','manager']));

grant select, insert, update, delete on public.business_contacts, public.invoices to authenticated;
