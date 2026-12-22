-- Guruh chat uchun jadvallar.
-- Supabase Dashboard → SQL Editor bo'limida bir marta ishga tushiring.

create table if not exists public.groups (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  owner_username text not null,
  members text[] not null default '{}',
  created_at timestamptz not null default now()
);

create table if not exists public.group_messages (
  id uuid primary key default gen_random_uuid(),
  group_id uuid references public.groups(id) on delete cascade,
  sender_username text not null,
  text text not null,
  created_at timestamptz not null default now()
);

alter table public.groups enable row level security;
alter table public.group_messages enable row level security;

-- Demo uchun ochiq siyosatlar (sayt anon kalit bilan ishlaydi)
drop policy if exists "groups read" on public.groups;
drop policy if exists "groups insert" on public.groups;
create policy "groups read" on public.groups for select using (true);
create policy "groups insert" on public.groups for insert with check (true);

drop policy if exists "group_messages read" on public.group_messages;
drop policy if exists "group_messages insert" on public.group_messages;
create policy "group_messages read" on public.group_messages for select using (true);
create policy "group_messages insert" on public.group_messages for insert with check (true);

-- Real vaqt (Realtime) uchun
alter publication supabase_realtime add table public.group_messages;
