-- Run once in Supabase SQL Editor (new project).

-- Server only (service role). RLS on with no policies.
create table if not exists pi_users (
  uid text primary key,
  username text not null,
  last_login timestamptz not null default now()
);

create table if not exists payments (
  id bigint generated always as identity primary key,
  username text not null,
  amount numeric not null,
  payment_id text not null unique,
  txid text,
  status text,
  created_at timestamptz not null default now()
);

create table if not exists user_profiles (
  username text primary key,
  plan_type text,
  subscription_expiry timestamptz
);

-- Used by the dashboard: each user sees only their own projects.
create table if not exists projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- Used by the email signup form.
create table if not exists registered_users (
  email text primary key,
  lang text,
  event_type text,
  updated_at timestamptz not null default now()
);

alter table pi_users enable row level security;
alter table payments enable row level security;
alter table user_profiles enable row level security;
alter table projects enable row level security;
alter table registered_users enable row level security;

drop policy if exists own_projects on projects;
create policy own_projects on projects for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists own_lead on registered_users;
create policy own_lead on registered_users for all to authenticated
  using (email = lower(auth.jwt() ->> 'email'))
  with check (email = lower(auth.jwt() ->> 'email'));

-- New Supabase projects need explicit grants for the Data API.
grant select, insert, update, delete on pi_users, payments, user_profiles to service_role;
grant select, insert, update, delete on projects, registered_users to authenticated, service_role;

-- Projects now belong to Pi users.
alter table projects add column if not exists owner_uid text;
alter table projects alter column user_id drop not null;

-- Free trial starts at first sign-in.
alter table pi_users add column if not exists trial_started_at timestamptz not null default now();
