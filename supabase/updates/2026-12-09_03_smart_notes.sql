-- Smart Notes ---------------------------------------------------------------
-- Run once in the Supabase SQL Editor (after 2026-12-09_02_calendar_planner.sql). Safe to run again.
--
-- A note is whatever you typed or dictated. The AI assistant reads notes that are waiting (status 'inbox'),
-- proposes what each one contains (tasks, to-dos) in "items", and you approve, edit or skip each proposal in the app.
-- Nothing becomes a task until you approve it.
--   status: inbox = waiting for the assistant, proposed = proposals waiting for you,
--           filed = every proposal answered, note = a plain note that is never sorted

create table if not exists public.notes (
  id         text primary key default gen_random_uuid()::text,
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  body       text not null default '' check (char_length(body) <= 20000),
  status     text not null default 'inbox' check (status in ('inbox', 'proposed', 'filed', 'note')),
  items      jsonb not null default '[]'::jsonb,
  scope      text check (scope in ('work', 'personal')),   -- Company / Personal, or empty
  category   text not null default '',                       -- category name inside that area, empty = General
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by text not null default 'app'
);
alter table public.notes add column if not exists scope text check (scope in ('work', 'personal'));
alter table public.notes add column if not exists category text not null default '';
create index if not exists notes_user_status_idx on public.notes (user_id, status, created_at desc);

drop trigger if exists touch_notes on public.notes;
create trigger touch_notes before update on public.notes for each row execute function public.touch_updated_at();

alter table public.notes enable row level security;
drop policy if exists "own notes" on public.notes;
create policy "own notes" on public.notes for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

revoke all on public.notes from anon;
grant select, insert, update, delete on public.notes to authenticated;
grant all on public.notes to service_role;

do $$
begin
  begin alter publication supabase_realtime add table public.notes; exception when duplicate_object then null; end;
end $$;
