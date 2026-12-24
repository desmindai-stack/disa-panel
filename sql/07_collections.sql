-- 07 · Koleksiyon (kullanıcı başına tek satır)
create table if not exists public.collections(
  owner uuid primary key references auth.users on delete cascade,
  items jsonb not null default '[]'::jsonb,
  hist jsonb not null default '[]'::jsonb,
  is_public boolean not null default false,
  updated_at timestamptz not null default now());
alter table public.collections enable row level security;
drop policy if exists col_sel on public.collections;
create policy col_sel on public.collections for select using (owner = auth.uid() or is_public);
drop policy if exists col_ins on public.collections;
create policy col_ins on public.collections for insert with check (owner = auth.uid());
drop policy if exists col_upd on public.collections;
create policy col_upd on public.collections for update using (owner = auth.uid()) with check (owner = auth.uid());
drop policy if exists col_del on public.collections;
create policy col_del on public.collections for delete using (owner = auth.uid());
grant select on public.collections to anon, authenticated;
grant insert, update, delete on public.collections to authenticated;
