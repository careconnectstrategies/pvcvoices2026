-- PVC Voices — members-only advocacy emails, with limits.
-- Run once in Supabase → SQL Editor. Safe to re-run.
--
-- Each letter request now emails HRS, ACC and AHA directly, so:
--   • only logged-in members can submit the form, and each request is
--     tied to the member who sent it
--   • members can read their own requests (the history on /welcome)
--   • a member can email each organization at most once every 30 days
--   • at most 20 requests in total per hour, site-wide (a safety net)
-- The site shows a friendly message when a limit is hit.

-- 1. Tie each request to the member who sent it.
alter table public.letter_requests
  add column if not exists user_id uuid references auth.users (id) on delete set null;

create index if not exists letter_requests_user_created
  on public.letter_requests (user_id, created_at desc);
create index if not exists letter_requests_created
  on public.letter_requests (created_at desc);

-- 2. Members only: insert as yourself, read only your own.
drop policy if exists "letter_requests: insert public" on public.letter_requests;
drop policy if exists "letter_requests: insert own" on public.letter_requests;
create policy "letter_requests: insert own"
  on public.letter_requests for insert
  to authenticated
  with check (user_id = auth.uid());

drop policy if exists "letter_requests: select own" on public.letter_requests;
create policy "letter_requests: select own"
  on public.letter_requests for select
  to authenticated
  using (user_id = auth.uid());

-- 3. Limits, checked by the database on every new request.
create or replace function public.letter_requests_limit()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  if exists (
    select 1 from public.letter_requests
    where user_id = new.user_id
      and created_at > now() - interval '30 days'
      and ((new.send_to_hrs and send_to_hrs)
        or (new.send_to_acc and send_to_acc)
        or (new.send_to_aha and send_to_aha))
  ) then
    raise exception 'LETTER_LIMIT_ORG';
  end if;

  if (
    select count(*) from public.letter_requests
    where created_at > now() - interval '1 hour'
  ) >= 20 then
    raise exception 'LETTER_LIMIT_SITE';
  end if;

  return new;
end;
$$;

drop trigger if exists letter_requests_limit on public.letter_requests;
create trigger letter_requests_limit
  before insert on public.letter_requests
  for each row execute function public.letter_requests_limit();

notify pgrst, 'reload schema';

-- 4. Check (keep this last so the result shows): both should say true.
select
  exists (select 1 from information_schema.columns
          where table_name = 'letter_requests' and column_name = 'user_id') as has_user_id,
  exists (select 1 from pg_trigger where tgname = 'letter_requests_limit') as has_limit;
