-- Managerial Response Exercise Schema
-- Run in the Supabase SQL Editor

-- 1. Table public.profiles (SHARED by all 9 tools, one row per user ever)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  email text not null,
  phone text not null,
  organization text not null,
  designation text not null,
  address text not null,
  consent_at timestamptz not null,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- 2. Table public.assessment_manager
create table if not exists public.assessment_manager (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  tool_slug text not null default 'manager',
  status text not null default 'not_started' check (status in ('not_started', 'in_progress', 'completed', 'expired')),
  terms_accepted_at timestamptz not null,
  started_at timestamptz,
  completed_at timestamptz,
  answers jsonb not null default '{}'::jsonb,
  scores jsonb,
  dominant_styles text[],
  reflections jsonb,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Index on (user_id, created_at desc)
create index if not exists idx_assessment_manager_user_created 
  on public.assessment_manager (user_id, created_at desc);

-- 3. Row Level Security (RLS)
alter table public.profiles enable row level security;
alter table public.assessment_manager enable row level security;

-- Drop existing policies if re-running
drop policy if exists "Users can view their own profile" on public.profiles;
drop policy if exists "Users can view their own assessments" on public.assessment_manager;

-- Logged-in users may ONLY SELECT their own rows.
-- NO insert/update/delete policies for authenticated users.
-- All writes go through Next.js route handlers / server actions via the admin (service role) client.
create policy "Users can view their own profile" 
  on public.profiles 
  for select 
  to authenticated 
  using (id = auth.uid());

create policy "Users can view their own assessments" 
  on public.assessment_manager 
  for select 
  to authenticated 
  using (user_id = auth.uid());

-- 4. Table public.assessment_selling_style
create table if not exists public.assessment_selling_style (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  tool_slug text not null default 'selling_style',
  status text not null default 'not_started' check (status in ('not_started', 'in_progress', 'completed', 'expired')),
  terms_accepted_at timestamptz not null,
  started_at timestamptz,
  completed_at timestamptz,
  answers jsonb not null default '{}'::jsonb,
  scores jsonb,
  dominant_styles text[],
  reflections jsonb,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Index on (user_id, created_at desc)
create index if not exists idx_assessment_selling_style_user_created 
  on public.assessment_selling_style (user_id, created_at desc);

-- Row Level Security (RLS)
alter table public.assessment_selling_style enable row level security;

drop policy if exists "Users can view their own selling style assessments" on public.assessment_selling_style;

create policy "Users can view their own selling style assessments" 
  on public.assessment_selling_style 
  for select 
  to authenticated 
  using (user_id = auth.uid());

-- 5. Table public.assessment_influencing
create table if not exists public.assessment_influencing (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  tool_slug text not null default 'influencing',
  status text not null default 'not_started' check (status in ('not_started', 'in_progress', 'completed', 'expired')),
  terms_accepted_at timestamptz not null,
  started_at timestamptz,
  completed_at timestamptz,
  answers jsonb not null default '{}'::jsonb,
  scores jsonb,
  dominant_styles text[],
  reflections jsonb,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Index on (user_id, created_at desc)
create index if not exists idx_assessment_influencing_user_created 
  on public.assessment_influencing (user_id, created_at desc);

-- Row Level Security (RLS)
alter table public.assessment_influencing enable row level security;

drop policy if exists "Users can view their own influencing assessments" on public.assessment_influencing;

create policy "Users can view their own influencing assessments" 
  on public.assessment_influencing 
  for select 
  to authenticated 
  using (user_id = auth.uid());


-- 7. Table public.assessment_personality
create table if not exists public.assessment_personality (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  tool_slug text not null default 'personality',
  status text not null default 'not_started' check (status in ('not_started', 'in_progress', 'completed', 'expired')),
  terms_accepted_at timestamptz not null,
  started_at timestamptz,
  completed_at timestamptz,
  answers jsonb not null default '{}'::jsonb,
  scores jsonb,
  dominant_styles text[],
  reflections jsonb,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Index on (user_id, created_at desc)
create index if not exists idx_assessment_personality_user_created 
  on public.assessment_personality (user_id, created_at desc);

-- Row Level Security (RLS)
alter table public.assessment_personality enable row level security;

drop policy if exists "Users can view their own personality assessments" on public.assessment_personality;

create policy "Users can view their own personality assessments" 
  on public.assessment_personality 
  for select 
  to authenticated 
  using (user_id = auth.uid());

-- 8. Table public.assessment_conflict
create table if not exists public.assessment_conflict (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  tool_slug text not null default 'conflict',
  status text not null default 'not_started' check (status in ('not_started', 'in_progress', 'completed', 'expired')),
  terms_accepted_at timestamptz not null,
  started_at timestamptz,
  completed_at timestamptz,
  answers jsonb not null default '{}'::jsonb,
  scores jsonb,
  dominant_styles text[],
  reflections jsonb,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Index on (user_id, created_at desc)
create index if not exists idx_assessment_conflict_user_created 
  on public.assessment_conflict (user_id, created_at desc);

-- Row Level Security (RLS)
alter table public.assessment_conflict enable row level security;

drop policy if exists "Users can view their own conflict assessments" on public.assessment_conflict;

create policy "Users can view their own conflict assessments" 
  on public.assessment_conflict 
  for select 
  to authenticated 
  using (user_id = auth.uid());

-- 9. Table public.assessment_style
create table if not exists public.assessment_style (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  tool_slug text not null default 'style',
  status text not null default 'not_started' check (status in ('not_started', 'in_progress', 'completed', 'expired')),
  terms_accepted_at timestamptz not null,
  started_at timestamptz,
  completed_at timestamptz,
  answers jsonb not null default '{}'::jsonb,
  scores jsonb,
  dominant_styles text[],
  reflections jsonb,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Index on (user_id, created_at desc)
create index if not exists idx_assessment_style_user_created 
  on public.assessment_style (user_id, created_at desc);

-- Row Level Security (RLS)
alter table public.assessment_style enable row level security;

drop policy if exists "Users can view their own style assessments" on public.assessment_style;

create policy "Users can view their own style assessments" 
  on public.assessment_style 
  for select 
  to authenticated 
  using (user_id = auth.uid());

-- 10. Table public.assessment_decision
create table if not exists public.assessment_decision (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  tool_slug text not null default 'decision',
  status text not null default 'not_started' check (status in ('not_started', 'in_progress', 'completed', 'expired')),
  terms_accepted_at timestamptz not null,
  started_at timestamptz,
  completed_at timestamptz,
  answers jsonb not null default '{}'::jsonb,
  scores jsonb,
  dominant_styles text[],
  reflections jsonb,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Index on (user_id, created_at desc)
create index if not exists idx_assessment_decision_user_created 
  on public.assessment_decision (user_id, created_at desc);

-- Row Level Security (RLS)
alter table public.assessment_decision enable row level security;

drop policy if exists "Users can view their own decision assessments" on public.assessment_decision;

create policy "Users can view their own decision assessments" 
  on public.assessment_decision 
  for select 
  to authenticated 
  using (user_id = auth.uid());
