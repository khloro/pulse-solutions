-- Run in a new Supabase project. Customer data is written by a trusted backend only.
create table if not exists public.customer_orders (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references auth.users(id) on delete cascade,
  product_name text not null,
  status text not null,
  total_cents integer not null check (total_cents >= 0),
  currency text not null default 'USD',
  created_at timestamptz not null default now()
);
create table if not exists public.customer_keys (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references auth.users(id) on delete cascade,
  order_id uuid references public.customer_orders(id) on delete set null,
  product_name text not null,
  license_key text not null,
  created_at timestamptz not null default now()
);
alter table public.customer_orders enable row level security;
alter table public.customer_keys enable row level security;
revoke all on public.customer_orders, public.customer_keys from anon, authenticated;
grant select on public.customer_orders, public.customer_keys to authenticated;
create policy "Customers read their orders" on public.customer_orders for select to authenticated using ((select auth.uid()) = customer_id);
create policy "Customers read their keys" on public.customer_keys for select to authenticated using ((select auth.uid()) = customer_id);
