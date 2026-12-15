create table if not exists public.inventory_items (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete restrict,
  name text not null,
  sku text,
  category text not null default 'General',
  quantity numeric(14,2) not null default 0 check (quantity >= 0),
  unit_cost numeric(14,2) not null default 0 check (unit_cost >= 0),
  selling_price numeric(14,2) not null default 0 check (selling_price >= 0),
  low_stock_threshold numeric(14,2) not null default 5 check (low_stock_threshold >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists inventory_items_business_idx
on public.inventory_items(business_id, name);

alter table public.inventory_items enable row level security;

create policy "Inventory select authorized"
on public.inventory_items for select
to authenticated
using (public.is_business_member(business_id));

create policy "Inventory insert authorized"
on public.inventory_items for insert
to authenticated
with check (
  user_id = (select auth.uid())
  and public.has_business_role(business_id, array['owner','admin','manager','staff'])
);

create policy "Inventory update authorized"
on public.inventory_items for update
to authenticated
using (public.has_business_role(business_id, array['owner','admin','manager','staff']))
with check (public.has_business_role(business_id, array['owner','admin','manager','staff']));

create policy "Inventory delete authorized"
on public.inventory_items for delete
to authenticated
using (public.has_business_role(business_id, array['owner','admin','manager']));

grant select, insert, update, delete on public.inventory_items to authenticated;
