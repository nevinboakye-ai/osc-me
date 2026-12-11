-- OSC.ME prototype schema. Server-only access with the service role key.
-- RLS is enabled on every table with no policies, so anon/authenticated clients can read and write nothing.
create table if not exists public.users (
  id text primary key,
  email text not null unique,
  doc jsonb not null,
  created_at timestamptz not null default now()
);
create table if not exists public.attempts (
  id text primary key,
  user_id text not null references public.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  doc jsonb not null
);
create index if not exists attempts_user_idx on public.attempts (user_id, created_at desc);
alter table public.users enable row level security;
alter table public.attempts enable row level security;

-- Private bucket for recordings. Access only through short-lived signed URLs created by the server.
insert into storage.buckets (id, name, public, file_size_limit)
values ('recordings', 'recordings', false, 1073741824)
on conflict (id) do nothing;
