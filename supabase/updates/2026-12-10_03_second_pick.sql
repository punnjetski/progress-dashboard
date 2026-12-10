-- Second pick: a Today's Priority task with no fixed hour, done only if there is time.
-- Run once in the Supabase SQL Editor. Safe to run again. It only adds one column; nothing existing changes.
alter table public.tasks add column if not exists second_date date;   -- the day this task was marked as a second pick
