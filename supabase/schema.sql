-- Run once in the Supabase SQL editor. See docs/account.md.
create table public.progress (
  user_id uuid primary key references auth.users (id) on delete cascade,
  snapshot jsonb not null check (octet_length(snapshot::text) <= 5242880),
  revision bigint not null default 1 check (revision > 0),
  updated_at timestamptz not null default now()
);
alter table public.progress enable row level security;
revoke all on public.progress from anon, authenticated;
grant select, insert, update on public.progress to authenticated;
create policy "read own" on public.progress for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "insert own" on public.progress for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "update own" on public.progress for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create function public.delete_account() returns void
language sql security definer set search_path = '' as $$
  delete from auth.users where id = auth.uid();
$$;
revoke execute on function public.delete_account() from public, anon;
grant execute on function public.delete_account() to authenticated;
