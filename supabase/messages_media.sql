-- Ovozli xabar / Video Note / Hadya / o'yinga oidish xabarlar uchun messages jadvali yangi maydonlar.
alter table public.messages
  add column if not exists msg_type text,
  add column if not exists audio_url text,
  add column if not exists video_note_url text,
  add column if not exists gift_name text,
  add column if not exists gift_coins integer;

-- "notifications" jadvali (ishgalar/notifikatsiya uchun).
create table if not exists public.notifications (
  id bigint generated always as identity primary key,
  from text not null,
  type text not null,
  text text not null,
  created_at timestamptz not null default now()
);

alter table public.notifications enable row level security;
drop policy if exists "notifications read all" on public.notifications;
create policy "notifications read all" on public.notifications for select using (true);
drop policy if exists "notifications insert all" on public.notifications;
create policy "notifications insert all" on public.notifications for insert with check (true);
alter publication supabase_realtime add table public.notifications;
