-- Snapshot of real OCC Mundial vacancies collected during market research.
-- Only the market-scan Edge Function (service role) reads it, so RLS is on
-- with no policies for clients.
create table public.market_vacancies (
  id uuid primary key default gen_random_uuid(),
  occ_id text unique,
  search_query text not null,
  title text not null,
  company text,
  salary_min integer,
  salary_max integer,
  modality text,
  location text,
  skills text[] not null default '{}',
  url text,
  collected_at timestamptz not null default now()
);

alter table public.market_vacancies enable row level security;
