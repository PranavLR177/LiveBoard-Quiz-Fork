-- ===== Feedback from testers (see supabase/migrations/20261202_feedback.sql) =====
-- The in-app Feedback form. Signed-in only, so each answer sits next to that account's usage. Only known questions are
-- kept, each trimmed; at most 10 a day per account. Nobody can read it through the API: you read it in the Supabase
-- Table editor. "Delete my data" removes it, and deleting the sign-in record cascades.
create table if not exists public.feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  created_at timestamptz not null default now(),
  answers jsonb not null,
  app text
);
create index if not exists feedback_user_day on public.feedback (user_id, created_at);
alter table public.feedback enable row level security;
revoke all on public.feedback from public, anon, authenticated;

create or replace function public.send_feedback(p_answers jsonb, p_app text default null)
returns void language plpgsql security definer set search_path = public as $$
declare v uuid := auth.uid(); v_clean jsonb := '{}'::jsonb; k text; v_val text;
begin
  if v is null then raise exception 'sign in required'; end if;
  if jsonb_typeof(p_answers) <> 'object' then raise exception 'Nothing to send.'; end if;
  foreach k in array array['used', 'best', 'annoyed', 'recall', 'recall_why', 'without', 'switch', 'other'] loop
    v_val := left(trim(coalesce(p_answers->>k, '')), case when k in ('recall', 'without') then 20 else 1500 end);
    if length(v_val) > 0 then v_clean := v_clean || jsonb_build_object(k, v_val); end if;
  end loop;
  if v_clean = '{}'::jsonb then raise exception 'Answer at least one question.'; end if;
  if (select count(*) from public.feedback f where f.user_id = v and f.created_at > now() - interval '1 day') >= 10 then
    raise exception 'Thanks, that''s plenty for today. Try again tomorrow.';
  end if;
  insert into public.feedback (user_id, answers, app) values (v, v_clean, left(p_app, 40));
end $$;
revoke all on function public.send_feedback(jsonb, text) from public;
grant execute on function public.send_feedback(jsonb, text) to authenticated;

-- "Delete my data" now removes feedback too
create or replace function public.delete_my_data()
returns bigint language plpgsql security definer set search_path = public as $$
declare v uuid := auth.uid(); v_gen bigint;
begin
  if v is null then raise exception 'sign in required'; end if;
  perform pg_advisory_xact_lock(hashtextextended(v::text, 0));
  delete from public.notes where user_id = v;
  delete from public.markers where user_id = v;
  delete from public.courses where user_id = v;
  delete from public.profiles where user_id = v;
  delete from public.recall_events where user_id = v;
  delete from public.quiz_results where user_id = v;
  delete from public.class_members where user_id = v;
  delete from public.ai_usage where user_id = v;
  delete from public.ai_minute where user_id = v;
  delete from public.feedback where user_id = v;
  delete from public.classes c where c.owner = v and (c.kind = 'teacher' or not exists (select 1 from public.class_members m where m.class_id = c.id));
  insert into public.sync_generation (user_id, gen) values (v, 1)
    on conflict (user_id) do update set gen = sync_generation.gen + 1
    returning gen into v_gen;
  return v_gen;
end $$;
revoke all on function public.delete_my_data() from public;
grant execute on function public.delete_my_data() to authenticated;
