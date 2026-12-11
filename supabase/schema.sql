-- FARO — Guía Financiera (Esquema + Roles Admin + RLS)
-- Ejecuta este script en Supabase -> SQL Editor

alter table public.profiles add column if not exists role text default 'user' not null;
alter table public.profiles add column if not exists email text;
alter table public.profiles add column if not exists full_name text;
alter table public.profiles add column if not exists created_at timestamptz default now();

grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.profiles to authenticated;
grant select, insert, update, delete on public.accounts to authenticated;
grant select, insert, update, delete on public.categories to authenticated;
grant select, insert, update, delete on public.transactions to authenticated;
grant select, insert, update, delete on public.savings_products to authenticated;
grant usage, select on all sequences in schema public to authenticated;

alter table public.profiles enable row level security;
alter table public.accounts enable row level security;
alter table public.categories enable row level security;
alter table public.transactions enable row level security;
alter table public.savings_products enable row level security;

-- Helper para verificar si el usuario actual es admin sin recursión RLS
create or replace function public.is_admin()
returns boolean
language sql
security definer
stable
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- Profiles: cada usuario ve/edita el suyo; el admin puede ver todos para exportar a Excel
drop policy if exists "Users manage own profile" on public.profiles;
create policy "Users manage own profile" on public.profiles
  for all to authenticated
  using (auth.uid() = id or public.is_admin())
  with check (auth.uid() = id or public.is_admin());

-- Accounts, Categories, Transactions: privados por usuario
drop policy if exists "Users manage own accounts" on public.accounts;
create policy "Users manage own accounts" on public.accounts
  for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users manage own categories" on public.categories;
create policy "Users manage own categories" on public.categories
  for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users manage own transactions" on public.transactions;
create policy "Users manage own transactions" on public.transactions
  for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Savings Products: SOLO LECTURA para usuarios normales; CRUD completo solo para ADMIN
drop policy if exists "Authenticated read/seed savings_products" on public.savings_products;
drop policy if exists "Authenticated manage savings_products" on public.savings_products;
drop policy if exists "Users read savings_products" on public.savings_products;
drop policy if exists "Admin manage savings_products" on public.savings_products;

create policy "Users read savings_products" on public.savings_products
  for select to authenticated
  using (true);

create policy "Admin manage savings_products" on public.savings_products
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- Para convertir TU cuenta en Administrador, reemplaza con tu correo y ejecuta:
-- update public.profiles set role = 'admin' where email = 'tu-correo@ejemplo.com';
