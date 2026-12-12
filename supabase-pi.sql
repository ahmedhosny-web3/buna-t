-- Run once in Supabase SQL Editor.
create table if not exists pi_users (
  uid text primary key,
  username text not null,
  last_login timestamptz not null default now()
);
-- RLS on with no policies: only the server (service role) can read or write.
alter table pi_users enable row level security;
alter table payments add column if not exists txid text;
