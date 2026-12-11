-- Loyalty balance cache per customer phone (storefront + admin dashboard).
-- Safe to re-run: creates table/policies only when missing.

create table if not exists public.loyalty_balances (
  id uuid primary key default gen_random_uuid(),
  customer_phone text not null,
  customer_name text not null default '',
  points integer not null default 0 check (points >= 0),
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  constraint loyalty_balances_phone_unique unique (customer_phone)
);

create index if not exists loyalty_balances_phone_idx
  on public.loyalty_balances (customer_phone);

create index if not exists loyalty_balances_updated_idx
  on public.loyalty_balances (updated_at desc);

alter table public.loyalty_balances enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'loyalty_balances'
      and policyname = 'loyalty_balances_select_all'
  ) then
    create policy loyalty_balances_select_all
      on public.loyalty_balances for select
      using (true);
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'loyalty_balances'
      and policyname = 'loyalty_balances_insert_all'
  ) then
    create policy loyalty_balances_insert_all
      on public.loyalty_balances for insert
      with check (true);
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'loyalty_balances'
      and policyname = 'loyalty_balances_update_all'
  ) then
    create policy loyalty_balances_update_all
      on public.loyalty_balances for update
      using (true)
      with check (true);
  end if;
end $$;

-- Keep Realtime enabled for live dashboard → storefront sync.
do $$
begin
  begin
    alter publication supabase_realtime add table public.loyalty_balances;
  exception
    when duplicate_object then null;
    when undefined_object then null;
  end;
  begin
    alter publication supabase_realtime add table public.loyalty_ledger;
  exception
    when duplicate_object then null;
    when undefined_object then null;
  end;
end $$;
