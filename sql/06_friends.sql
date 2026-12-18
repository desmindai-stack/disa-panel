-- 06 · Arkadaşlık
create table if not exists public.friendships(
  from_id uuid not null references auth.users on delete cascade,
  to_id uuid not null references auth.users on delete cascade,
  status text not null default 'pending' check (status in ('pending','accepted')),
  created_at timestamptz not null default now(),
  primary key(from_id,to_id),
  check (from_id<>to_id));
alter table public.friendships enable row level security;
drop policy if exists fr_sel on public.friendships;
create policy fr_sel on public.friendships for select using (auth.uid() in (from_id,to_id));
drop policy if exists fr_del on public.friendships;
create policy fr_del on public.friendships for delete using (auth.uid() in (from_id,to_id));

create or replace function public.add_friend(target uuid) returns text
language plpgsql security definer set search_path=public as $$
declare me uuid:=auth.uid(); st text;
begin
  if me is null then raise exception 'auth'; end if;
  if target=me then raise exception 'self'; end if;
  if not exists(select 1 from profiles where id=target) then raise exception 'notfound'; end if;
  select status into st from friendships where from_id=target and to_id=me;
  if st is not null then update friendships set status='accepted' where from_id=target and to_id=me; return 'accepted'; end if;
  select status into st from friendships where from_id=me and to_id=target;
  if st is not null then return st; end if;
  insert into friendships(from_id,to_id) values(me,target); return 'pending';
end $$;
revoke all on function public.add_friend(uuid) from public, anon;
grant execute on function public.add_friend(uuid) to authenticated;

do $$ begin
  alter publication supabase_realtime add table public.friendships;
exception when duplicate_object then null; end $$;
