-- One scan = one student story compared against one OCC job search.
create table public.scans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  query text not null check (char_length(query) between 2 and 80),
  location text not null default '' check (char_length(location) <= 80),
  story text not null default '' check (char_length(story) <= 2000),
  created_at timestamptz not null default now()
);

create index scans_user_id_idx on public.scans (user_id);
create index scans_search_idx on public.scans (lower(query), lower(location), created_at desc);

-- Vacancies fetched from OCC Mundial through Apify. Written only by the
-- market-scan Edge Function with the service role.
create table public.vacancies (
  id uuid primary key default gen_random_uuid(),
  scan_id uuid not null references public.scans (id) on delete cascade,
  occ_id text,
  title text not null,
  company text,
  salary_min integer,
  salary_max integer,
  modality text,
  location text,
  skills text[] not null default '{}',
  url text,
  created_at timestamptz not null default now()
);

create index vacancies_scan_id_idx on public.vacancies (scan_id);

alter table public.scans enable row level security;
alter table public.vacancies enable row level security;

create policy "Users read their own scans" on public.scans
  for select to authenticated using (user_id = (select auth.uid()));

create policy "Users create their own scans" on public.scans
  for insert to authenticated with check (user_id = (select auth.uid()));

create policy "Users read vacancies of their own scans" on public.vacancies
  for select to authenticated using (
    exists (
      select 1 from public.scans s
      where s.id = vacancies.scan_id and s.user_id = (select auth.uid())
    )
  );

alter publication supabase_realtime add table public.vacancies;
