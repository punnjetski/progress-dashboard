-- Adds the "awaiting" (Awaiting Approval) task status.
-- Run once in the Supabase SQL Editor. Safe to run again. No data is changed.
alter table public.tasks drop constraint if exists tasks_status_check;
alter table public.tasks
  add constraint tasks_status_check
  check (status in ('todo', 'doing', 'blocked', 'awaiting', 'done'));
