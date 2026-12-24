-- 08 · Ortak sohbet: genel oda, arkadaş mesajı (dm), masa sohbeti
-- Oda adları: 'genel' · 'masa:<masa id>' · 'dm:<küçük uid>:<büyük uid>'

-- [1] Tablolar
create table if not exists public.chat_messages(
  id bigint generated always as identity primary key,
  room text not null check (room='genel' or room ~ '^masa:[0-9a-f-]{36}$' or room ~ '^dm:[0-9a-f-]{36}:[0-9a-f-]{36}$'),
  sender uuid not null default auth.uid() references auth.users on delete cascade,
  sender_name text not null default '',
  body text not null check (char_length(body) between 1 and 500),
  created_at timestamptz not null default now());
create index if not exists chat_room_idx on public.chat_messages(room, id desc);
create index if not exists chat_sender_idx on public.chat_messages(sender, created_at desc);
create table if not exists public.chat_admins(user_id uuid primary key references auth.users on delete cascade);
create table if not exists public.chat_mutes(
  user_id uuid primary key references auth.users on delete cascade,
  until timestamptz not null,
  by_id uuid default auth.uid());
create table if not exists public.chat_blocks(
  blocker uuid not null default auth.uid() references auth.users on delete cascade,
  blocked uuid not null references auth.users on delete cascade,
  created_at timestamptz not null default now(),
  primary key(blocker, blocked));
create table if not exists public.chat_reports(
  id bigint generated always as identity primary key,
  message_id bigint not null references public.chat_messages on delete cascade,
  reporter uuid not null default auth.uid() references auth.users on delete cascade,
  reason text not null default '' check (char_length(reason)<=300),
  created_at timestamptz not null default now(),
  unique(message_id, reporter));

-- [2] Yardımcı fonksiyonlar
create or replace function public.chat_is_admin() returns boolean
language sql stable security definer set search_path=public as $$
  select exists(select 1 from chat_admins where user_id=auth.uid()) $$;

create or replace function public.chat_can(r text) returns boolean
language plpgsql stable security definer set search_path=public as $$
declare me uuid:=auth.uid();
begin
  if me is null then return false; end if;
  if r='genel' then return true; end if;
  if r like 'dm:%' then return me::text in (split_part(r,':',2), split_part(r,':',3)); end if;
  if r like 'masa:%' then return exists(select 1 from table_seats s where s.table_id::text=split_part(r,':',2) and s.user_id=me); end if;
  return false;
end $$;

create or replace function public.chat_before_insert() returns trigger
language plpgsql security definer set search_path=public as $$
declare me uuid:=auth.uid(); other uuid; n int;
begin
  if me is null then raise exception 'auth'; end if;
  new.sender:=me; new.created_at:=now(); new.body:=btrim(new.body);
  if char_length(new.body)=0 then raise exception 'empty'; end if;
  select coalesce((select username from profiles where id=me),'?') into new.sender_name;
  if exists(select 1 from chat_mutes where user_id=me and until>now()) then raise exception 'muted'; end if;
  select count(*) into n from chat_messages where sender=me and created_at>now()-interval '10 seconds';
  if n>=5 then raise exception 'slow'; end if;
  select count(*) into n from chat_messages where sender=me and created_at>now()-interval '60 seconds';
  if n>=20 then raise exception 'slow'; end if;
  if new.room like 'dm:%' then
    if split_part(new.room,':',2)>=split_part(new.room,':',3) then raise exception 'room'; end if;
    other:=case when split_part(new.room,':',2)=me::text then split_part(new.room,':',3)::uuid else split_part(new.room,':',2)::uuid end;
    if exists(select 1 from chat_blocks where blocker=other and blocked=me) then raise exception 'blocked'; end if;
    if not exists(select 1 from friendships f where f.status='accepted' and ((f.from_id=me and f.to_id=other) or (f.from_id=other and f.to_id=me))) then raise exception 'notfriend'; end if;
  end if;
  if random()<0.02 then
    delete from chat_messages where (room='genel' and created_at<now()-interval '30 days') or (room like 'masa:%' and created_at<now()-interval '7 days');
  end if;
  return new;
end $$;
drop trigger if exists chat_bi on public.chat_messages;
create trigger chat_bi before insert on public.chat_messages for each row execute function public.chat_before_insert();

-- [3] Erişim kuralları
alter table public.chat_messages enable row level security;
alter table public.chat_admins enable row level security;
alter table public.chat_mutes enable row level security;
alter table public.chat_blocks enable row level security;
alter table public.chat_reports enable row level security;

drop policy if exists chat_sel on public.chat_messages;
create policy chat_sel on public.chat_messages for select to authenticated
  using (public.chat_can(room) and not exists(select 1 from public.chat_blocks b where b.blocker=auth.uid() and b.blocked=sender));
drop policy if exists chat_ins on public.chat_messages;
create policy chat_ins on public.chat_messages for insert to authenticated with check (sender=auth.uid() and public.chat_can(room));
drop policy if exists chat_del on public.chat_messages;
create policy chat_del on public.chat_messages for delete to authenticated using (sender=auth.uid() or public.chat_is_admin());

drop policy if exists chat_adm_sel on public.chat_admins;
create policy chat_adm_sel on public.chat_admins for select to authenticated using (user_id=auth.uid());

drop policy if exists chat_mute_sel on public.chat_mutes;
create policy chat_mute_sel on public.chat_mutes for select to authenticated using (user_id=auth.uid() or public.chat_is_admin());
drop policy if exists chat_mute_ins on public.chat_mutes;
create policy chat_mute_ins on public.chat_mutes for insert to authenticated with check (public.chat_is_admin());
drop policy if exists chat_mute_upd on public.chat_mutes;
create policy chat_mute_upd on public.chat_mutes for update to authenticated using (public.chat_is_admin()) with check (public.chat_is_admin());
drop policy if exists chat_mute_del on public.chat_mutes;
create policy chat_mute_del on public.chat_mutes for delete to authenticated using (public.chat_is_admin());

drop policy if exists chat_blk_all on public.chat_blocks;
create policy chat_blk_all on public.chat_blocks for all to authenticated using (blocker=auth.uid()) with check (blocker=auth.uid() and blocked<>auth.uid());

drop policy if exists chat_rep_ins on public.chat_reports;
create policy chat_rep_ins on public.chat_reports for insert to authenticated with check (reporter=auth.uid());
drop policy if exists chat_rep_sel on public.chat_reports;
create policy chat_rep_sel on public.chat_reports for select to authenticated using (public.chat_is_admin());
drop policy if exists chat_rep_del on public.chat_reports;
create policy chat_rep_del on public.chat_reports for delete to authenticated using (public.chat_is_admin());

grant select, insert, delete on public.chat_messages to authenticated;
grant select on public.chat_admins to authenticated;
grant select, insert, update, delete on public.chat_mutes to authenticated;
grant select, insert, delete on public.chat_blocks to authenticated;
grant select, insert, delete on public.chat_reports to authenticated;
revoke all on function public.chat_can(text) from public, anon;
grant execute on function public.chat_can(text) to authenticated;
revoke all on function public.chat_is_admin() from public, anon;
grant execute on function public.chat_is_admin() to authenticated;

-- [4] Canlı yayın (Realtime)
do $$ begin
  alter publication supabase_realtime add table public.chat_messages;
exception when duplicate_object then null; end $$;

-- [5] Yönetici: siteye ilk kayıt olan hesap (site sahibi)
insert into public.chat_admins(user_id)
  select id from auth.users order by created_at asc limit 1
  on conflict do nothing;
