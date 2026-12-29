-- 10 · Küçük listeler: istek listesi, takas geçmişi (kullanıcı + tür başına tek satır)
create table if not exists public.user_lists(
  owner uuid not null references auth.users on delete cascade,
  kind text not null check (kind in ('wish','trades')),
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (owner, kind));
alter table public.user_lists enable row level security;
drop policy if exists ul_all on public.user_lists;
create policy ul_all on public.user_lists for all to authenticated using (owner = auth.uid()) with check (owner = auth.uid());
revoke all on public.user_lists from anon;
grant select, insert, update, delete on public.user_lists to authenticated;
