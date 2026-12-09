-- Calendar, deadline types, Daily Planner and records.
-- Run once in the Supabase SQL Editor (after 2026-12-09_01_awaiting_approval.sql). Safe to run again.
-- Nothing existing is changed or deleted: it only adds columns, tables, rules and two triggers.

-- 1. Deadline type and the original deadline -------------------------------
-- 'own'    : the owner set it; it moves freely.
-- 'others' : a manager or customer set it. The first deadline is kept in original_due and never changes.

alter table public.tasks add column if not exists deadline_kind text not null default 'own';
alter table public.tasks add column if not exists original_due date;
alter table public.tasks drop constraint if exists tasks_deadline_kind_check;
alter table public.tasks add constraint tasks_deadline_kind_check check (deadline_kind in ('own', 'others'));

-- 2. History of every deadline move (written by a trigger, so the app and the AI are both covered) --

create table if not exists public.deadline_moves (
  id          text primary key default gen_random_uuid()::text,
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  task_id     text not null,
  from_due    date,
  to_due      date,
  moved_at    timestamptz not null default now(),
  moved_by    text not null default 'app'
);
create index if not exists deadline_moves_user_task_idx on public.deadline_moves (user_id, task_id, moved_at);

create or replace function public.tasks_deadline_guard() returns trigger
language plpgsql as $$
begin
  if new.deadline_kind = 'others' and new.original_due is null then
    new.original_due := case when tg_op = 'UPDATE' and old.due is not null then old.due else new.due end;
  end if;
  return new;
end $$;

create or replace function public.tasks_log_deadline_move() returns trigger
language plpgsql as $$
begin
  if old.due is not null and new.due is distinct from old.due then
    insert into public.deadline_moves (user_id, task_id, from_due, to_due, moved_by)
    values (new.user_id, new.id, old.due, new.due, coalesce(new.updated_by, 'app'));
  end if;
  return new;
end $$;

drop trigger if exists tasks_deadline_guard_trg on public.tasks;
create trigger tasks_deadline_guard_trg before insert or update on public.tasks
  for each row execute function public.tasks_deadline_guard();
drop trigger if exists tasks_log_deadline_move_trg on public.tasks;
create trigger tasks_log_deadline_move_trg after update of due on public.tasks
  for each row execute function public.tasks_log_deadline_move();

-- 3. Appointments copied in from Google Calendar by an AI assistant (read-only in the app) --
-- Times are wall-clock times in the owner's timezone (like every other date in this app).

create table if not exists public.external_events (
  id          text primary key default gen_random_uuid()::text,
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  source      text not null default 'google',
  external_id text not null,
  title       text not null default '',
  day         date not null,                       -- first day
  end_day     date,                                -- last day (inclusive) for all-day events that span days
  start_time  time,
  end_time    time,
  all_day     boolean not null default false,
  location    text not null default '',
  calendar    text not null default '',
  synced_at   timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  updated_by  text not null default 'app',
  unique (user_id, source, external_id)
);
create index if not exists external_events_user_day_idx on public.external_events (user_id, day);

-- 4. Daily Planner blocks -----------------------------------------------------
-- One row per block. Rows are kept after the day ends: that is the history.

create table if not exists public.planner_blocks (
  id            text primary key default gen_random_uuid()::text,
  user_id       uuid not null default auth.uid() references auth.users(id) on delete cascade,
  day           date not null,
  task_id       text not null,
  subtask_index smallint,                          -- null = the whole task
  label         text not null default '',          -- the task / subtask title when the block was made
  start_time    time not null,
  minutes       smallint not null check (minutes between 5 and 720),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  updated_by    text not null default 'app'
);
create index if not exists planner_blocks_user_day_idx on public.planner_blocks (user_id, day);
create index if not exists planner_blocks_user_task_idx on public.planner_blocks (user_id, task_id);

drop trigger if exists touch_external_events on public.external_events;
create trigger touch_external_events before update on public.external_events for each row execute function public.touch_updated_at();
drop trigger if exists touch_planner_blocks on public.planner_blocks;
create trigger touch_planner_blocks before update on public.planner_blocks for each row execute function public.touch_updated_at();

-- 5. Privacy, permissions, live updates ------------------------------------

alter table public.deadline_moves  enable row level security;
alter table public.external_events enable row level security;
alter table public.planner_blocks  enable row level security;

drop policy if exists "own deadline_moves" on public.deadline_moves;
create policy "own deadline_moves" on public.deadline_moves for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
drop policy if exists "own external_events" on public.external_events;
create policy "own external_events" on public.external_events for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
drop policy if exists "own planner_blocks" on public.planner_blocks;
create policy "own planner_blocks" on public.planner_blocks for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

revoke all on public.deadline_moves, public.external_events, public.planner_blocks from anon;
-- The app only reads appointments and history; only the AI gateway (service role) writes appointments.
grant select, insert on public.deadline_moves to authenticated;
grant select on public.external_events to authenticated;
grant select, insert, update, delete on public.planner_blocks to authenticated;
grant all on public.deadline_moves, public.external_events, public.planner_blocks to service_role;

do $$
begin
  begin alter publication supabase_realtime add table public.external_events; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.planner_blocks;  exception when duplicate_object then null; end;
end $$;
