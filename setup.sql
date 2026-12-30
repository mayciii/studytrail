begin;
create table public.studytrail_profiles (
 user_id uuid primary key references auth.users(id) on delete cascade,
 revision integer not null default 1 check(revision>0),
 payload jsonb not null check(jsonb_typeof(payload)='object')
);
alter table public.studytrail_profiles enable row level security;
revoke all on public.studytrail_profiles from public, anon, authenticated;
grant select,insert,update on public.studytrail_profiles to authenticated;
create policy own_studytrail on public.studytrail_profiles for all to authenticated
using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
commit;
