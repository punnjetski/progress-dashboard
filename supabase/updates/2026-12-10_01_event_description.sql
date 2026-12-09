-- Appointment details copied from Google Calendar, so they can be read in the app.
alter table public.external_events add column if not exists description text not null default '';
notify pgrst, 'reload schema';
