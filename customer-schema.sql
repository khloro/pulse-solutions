-- Run this once in the Supabase SQL editor of a new project.
--
-- Rows are written by the trusted backend only (the webhook, using the project's
-- service-role key, which bypasses row-level security). Customers buy anonymously
-- with just an email, so orders and keys are keyed by that email. A signed-in
-- customer can READ only the rows whose email matches their verified login email,
-- so everything ever bought with that email shows up when they log in.

create table if not exists public.customer_orders (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  order_ref text,
  product_name text not null,
  status text not null,
  total_cents integer not null check (total_cents >= 0),
  currency text not null default 'USD',
  created_at timestamptz not null default now()
);

create table if not exists public.customer_keys (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  order_id uuid references public.customer_orders(id) on delete set null,
  product_name text not null,
  license_key text not null,
  expires_at timestamptz,
  created_at timestamptz not null default now()
);

-- For databases created before expires_at existed, add it in place (safe to re-run).
alter table public.customer_keys add column if not exists expires_at timestamptz;

create index if not exists customer_orders_email_idx on public.customer_orders (lower(email));
create index if not exists customer_keys_email_idx on public.customer_keys (lower(email));

-- Guard against duplicate webhook deliveries: one row per payment, one per license.
create unique index if not exists customer_orders_ref_idx on public.customer_orders (order_ref) where order_ref is not null;
create unique index if not exists customer_keys_license_idx on public.customer_keys (license_key);

alter table public.customer_orders enable row level security;
alter table public.customer_keys enable row level security;

-- Clients may only SELECT; all writes come from the service-role backend.
revoke all on public.customer_orders, public.customer_keys from anon, authenticated;
grant select on public.customer_orders, public.customer_keys to authenticated;

create policy "Customers read their orders" on public.customer_orders
  for select to authenticated
  using (lower(email) = lower(auth.email()));

create policy "Customers read their keys" on public.customer_keys
  for select to authenticated
  using (lower(email) = lower(auth.email()));
