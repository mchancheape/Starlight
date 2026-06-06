-- ===========================================================================
-- Starlight database schema
-- Run this once in your Supabase project: Dashboard → SQL Editor → New query →
-- paste this whole file → Run. See SETUP.md.
-- ===========================================================================

-- ---------------------------------------------------------------------------
-- profiles: one row per signed-in user (mirrors auth.users)
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  email       text,
  created_at  timestamptz not null default now()
);

-- Automatically create a profile row when a new user signs up.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email)
  values (new.id, new.email)
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- sessions: one mock-interview session
-- ---------------------------------------------------------------------------
create table if not exists public.sessions (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references auth.users (id) on delete cascade,
  job_title        text not null,
  job_source       text not null check (job_source in ('paste', 'link', 'title')),
  job_description  text,                       -- resolved JD text used as knowledge base
  cv_path          text,                       -- path in the 'cvs' storage bucket
  num_questions    int  not null check (num_questions in (5, 10, 15)),
  status           text not null default 'in_progress'
                     check (status in ('in_progress', 'completed')),
  overall_rating   int,                        -- 0-100, set on completion
  summary          jsonb,                      -- pattern analysis from /api/summary
  created_at       timestamptz not null default now()
);

create index if not exists sessions_user_id_idx on public.sessions (user_id, created_at desc);

-- ---------------------------------------------------------------------------
-- questions: the generated questions for a session
-- ---------------------------------------------------------------------------
create table if not exists public.questions (
  id                 uuid primary key default gen_random_uuid(),
  session_id         uuid not null references public.sessions (id) on delete cascade,
  position           int  not null,            -- 1-based order in the interview
  prompt             text not null,
  target_competency  text                      -- what this question probes
);

create index if not exists questions_session_id_idx on public.questions (session_id, position);

-- ---------------------------------------------------------------------------
-- answers: the user's response to a question + its STAR-L scoring
-- ---------------------------------------------------------------------------
create table if not exists public.answers (
  id              uuid primary key default gen_random_uuid(),
  question_id     uuid not null references public.questions (id) on delete cascade,
  transcript      text not null,
  scores          jsonb not null,             -- { situation:{present,evidence}, ... }
  score_total     int  not null,              -- 0-10
  missing         jsonb not null default '[]', -- ["result","learning"]
  used_data_stats boolean not null default false,
  feedback        text,
  example_answer  text,
  created_at      timestamptz not null default now()
);

create index if not exists answers_question_id_idx on public.answers (question_id);

-- ===========================================================================
-- Row-Level Security: every user can only read/write their own data.
-- ===========================================================================
alter table public.profiles  enable row level security;
alter table public.sessions  enable row level security;
alter table public.questions enable row level security;
alter table public.answers   enable row level security;

-- profiles
drop policy if exists "own profile" on public.profiles;
create policy "own profile" on public.profiles
  for all using (auth.uid() = id) with check (auth.uid() = id);

-- sessions
drop policy if exists "own sessions" on public.sessions;
create policy "own sessions" on public.sessions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- questions: access allowed when the parent session belongs to the user
drop policy if exists "own questions" on public.questions;
create policy "own questions" on public.questions
  for all using (
    exists (
      select 1 from public.sessions s
      where s.id = questions.session_id and s.user_id = auth.uid()
    )
  ) with check (
    exists (
      select 1 from public.sessions s
      where s.id = questions.session_id and s.user_id = auth.uid()
    )
  );

-- answers: access allowed when the question's session belongs to the user
drop policy if exists "own answers" on public.answers;
create policy "own answers" on public.answers
  for all using (
    exists (
      select 1
      from public.questions q
      join public.sessions s on s.id = q.session_id
      where q.id = answers.question_id and s.user_id = auth.uid()
    )
  ) with check (
    exists (
      select 1
      from public.questions q
      join public.sessions s on s.id = q.session_id
      where q.id = answers.question_id and s.user_id = auth.uid()
    )
  );

-- ===========================================================================
-- Storage: a private bucket for uploaded CVs, scoped per-user by folder.
-- Files are stored at  cvs/<user_id>/<filename>.
-- ===========================================================================
insert into storage.buckets (id, name, public)
values ('cvs', 'cvs', false)
on conflict (id) do nothing;

drop policy if exists "own cv files" on storage.objects;
create policy "own cv files" on storage.objects
  for all to authenticated
  using (
    bucket_id = 'cvs' and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'cvs' and (storage.foldername(name))[1] = auth.uid()::text
  );
