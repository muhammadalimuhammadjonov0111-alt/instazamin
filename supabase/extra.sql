-- Online holat va storylar uchun qo'shimcha ustunlar/jadval.
-- Supabase Dashboard → SQL Editor'da bir marta ishga tushiring.

-- Online holat (last_seen)
alter table public.profiles add column if not exists last_seen timestamptz;

-- Storylar
create table if not exists public.stories (
  id uuid primary key default gen_random_uuid(),
  username text not null,
  media_url text not null,
  caption text default '',
  created_at timestamptz not null default now()
);
alter table public.stories enable row level security;
drop policy if exists "stories read" on public.stories;
drop policy if exists "stories insert" on public.stories;
create policy "stories read" on public.stories for select using (true);
create policy "stories insert" on public.stories for insert with check (true);
alter publication supabase_realtime add table public.stories;
