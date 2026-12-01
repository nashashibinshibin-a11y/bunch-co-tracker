-- bunch & co Tracker — Supabase schema (Campaign & Product Performance)
-- Run once in the Supabase SQL Editor to enable real-time sync between both partners' phones.

create table if not exists public.bunch_products (
  id text primary key,
  workspace_id text not null default 'bunch-and-co-main',
  name text not null,
  condition text not null default 'testing'
    check (condition in ('testing', 'winning', 'scaling', 'paused')),
  is_sample boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.bunch_logs (
  id text primary key,
  workspace_id text not null default 'bunch-and-co-main',
  type text not null check (type in ('campaign', 'misc_expense')),
  date text not null,
  note text,
  is_sample boolean not null default false,
  product_id text,
  revenue numeric,
  ad_spend numeric,
  product_cost numeric,
  waiting_amount numeric,
  rto_loss numeric,
  amount numeric,
  category text check (category in ('Tools', 'Shopify', 'Wallet', 'Other')),
  paid_by text check (paid_by in ('partner1', 'partner2', 'store')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_bunch_logs_workspace_date
  on public.bunch_logs (workspace_id, date desc);

create table if not exists public.bunch_settings (
  workspace_id text primary key,
  pin text not null default '1234',
  is_default_pin boolean not null default true,
  partner1_name text not null default 'Partner 1',
  partner2_name text not null default 'Partner 2',
  updated_at timestamptz not null default now()
);

alter table public.bunch_products enable row level security;
alter table public.bunch_logs enable row level security;
alter table public.bunch_settings enable row level security;

drop policy if exists "workspace products access" on public.bunch_products;
create policy "workspace products access" on public.bunch_products
  for all using (true) with check (true);

drop policy if exists "workspace logs access" on public.bunch_logs;
create policy "workspace logs access" on public.bunch_logs
  for all using (true) with check (true);

drop policy if exists "workspace settings access" on public.bunch_settings;
create policy "workspace settings access" on public.bunch_settings
  for all using (true) with check (true);

-- Realtime: so DELETE events carry the workspace_id filter column
alter table public.bunch_products replica identity full;
alter table public.bunch_logs replica identity full;

alter publication supabase_realtime add table public.bunch_products;
alter publication supabase_realtime add table public.bunch_logs;
alter publication supabase_realtime add table public.bunch_settings;
