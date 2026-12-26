-- 09 · Kalıcı katalog: hazır deste listeleri ve kart verisi (dış kaynak kesilse de kaybolmaz)
-- Yazma yalnız sunucudan (gizli anahtar) yapılır; herkes okuyabilir.

-- [1] Hazır desteler
create table if not exists public.precon_decks(
  f text primary key,
  name text not null,
  set_code text not null default '',
  year text not null default '',
  commanders jsonb not null default '[]'::jsonb,
  cards jsonb not null default '[]'::jsonb,
  info jsonb not null default '{}'::jsonb,
  ci jsonb not null default '[]'::jsonb,
  fetched_at timestamptz not null default now());
alter table public.precon_decks enable row level security;
drop policy if exists precon_sel on public.precon_decks;
create policy precon_sel on public.precon_decks for select using (true);
grant select on public.precon_decks to anon, authenticated;

-- [2] Kart verisi
create table if not exists public.card_data(
  name text primary key,
  oracle_id text,
  data jsonb not null,
  fetched_at timestamptz not null default now());
alter table public.card_data enable row level security;
drop policy if exists card_data_sel on public.card_data;
create policy card_data_sel on public.card_data for select using (true);
grant select on public.card_data to anon, authenticated;
