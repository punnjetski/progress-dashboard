-- Planner safety: day changes that are all-or-nothing, and blocks that stand for an appointment.
-- Run once in the Supabase SQL Editor (after 2026-12-10_01_event_description.sql). Safe to run again.
-- Nothing existing is changed or deleted: it adds one column and one function.

-- 1. A block can stand for an appointment (the meeting itself, not extra time) ------------------
alter table public.planner_blocks add column if not exists event_id text;   -- external_events.id

-- 2. Replace / change a day's blocks in ONE transaction (used by the AI gateway's set_planner) ----
-- p_expected : the blocks the gateway read ([{id, updated_at}]). If the day changed since (the web page
--              or another assistant added, moved or removed a block) nothing is written and 'planner_changed' is raised.
-- p_delete   : block ids to remove.   p_upsert : blocks to add or change.
-- If any statement fails, Postgres rolls the whole function back, so the day is never left half-written.
create or replace function public.planner_apply(p_user uuid, p_day date, p_expected jsonb, p_delete text[], p_upsert jsonb)
returns void
language plpgsql
set search_path = public
as $$
begin
  perform 1 from public.planner_blocks where user_id = p_user and day = p_day for update;

  if exists (
    select 1
    from (select id, updated_at from public.planner_blocks where user_id = p_user and day = p_day) c
    full join (select x.id, x.updated_at::timestamptz as updated_at
               from jsonb_to_recordset(coalesce(p_expected, '[]'::jsonb)) as x(id text, updated_at text)) e on e.id = c.id
    where c.id is null or e.id is null or (e.updated_at is not null and c.updated_at is distinct from e.updated_at)
  ) then
    raise exception 'planner_changed';
  end if;

  delete from public.planner_blocks where user_id = p_user and day = p_day and id = any(coalesce(p_delete, '{}'));

  insert into public.planner_blocks (id, user_id, day, task_id, subtask_index, label, start_time, minutes, event_id, updated_by)
  select x.id, p_user, p_day, x.task_id, x.subtask_index, coalesce(x.label, ''), x.start_time::time, x.minutes, x.event_id, coalesce(x.updated_by, 'app')
  from jsonb_to_recordset(coalesce(p_upsert, '[]'::jsonb))
       as x(id text, task_id text, subtask_index smallint, label text, start_time text, minutes smallint, event_id text, updated_by text)
  on conflict (id) do update set
    task_id = excluded.task_id, subtask_index = excluded.subtask_index, label = excluded.label,
    start_time = excluded.start_time, minutes = excluded.minutes, event_id = excluded.event_id, updated_by = excluded.updated_by
  where public.planner_blocks.user_id = p_user and public.planner_blocks.day = p_day;
end $$;

-- Only the gateway (service role) may call it. The web page keeps using its own row-level-security rules.
revoke all on function public.planner_apply(uuid, date, jsonb, text[], jsonb) from public, anon, authenticated;
grant execute on function public.planner_apply(uuid, date, jsonb, text[], jsonb) to service_role;
