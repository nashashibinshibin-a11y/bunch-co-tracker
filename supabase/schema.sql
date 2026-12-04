-- bunch & co Tracker — Supabase schema (1 campaign = 1 product)
-- Run once in the Supabase SQL Editor so Shibin & Shamil see the same live data.

create table if not exists public.bunch_products_v4 (
  id text primary key,
  workspace_id text not null default 'bunch-and-co-main',
  name text not null,
  selling_price numeric not null default 0,
  supplier_price numeric not null default 0,
  status text not null default 'testing'
    check (status in ('testing', 'winning', 'scaling', 'paused')),
  is_sample boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.bunch_entries_v4 (
  id text primary key,
  workspace_id text not null default 'bunch-and-co-main',
  kind text not null check (kind in ('daily', 'rto')),
  product_id text not null,
  date text not null,
  note text,
  ad_spend numeric,
  cod_orders numeric,
  prepaid_orders numeric,
  selling_price numeric,
  supplier_price numeric,
  rto_loss numeric,
  revenue_override numeric,
  supplier_cost_override numeric,
  amount numeric,
  is_sample boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_bunch_entries_v4_workspace_date
  on public.bunch_entries_v4 (workspace_id, date desc);

alter table public.bunch_products_v4 enable row level security;
alter table public.bunch_entries_v4 enable row level security;

drop policy if exists "workspace products v4 access" on public.bunch_products_v4;
create policy "workspace products v4 access" on public.bunch_products_v4
  for all using (true) with check (true);

drop policy if exists "workspace entries v4 access" on public.bunch_entries_v4;
create policy "workspace entries v4 access" on public.bunch_entries_v4
  for all using (true) with check (true);

-- So realtime DELETE events include workspace_id for filtering
alter table public.bunch_products_v4 replica identity full;
alter table public.bunch_entries_v4 replica identity full;

alter publication supabase_realtime add table public.bunch_products_v4;
alter publication supabase_realtime add table public.bunch_entries_v4;
