-- Scans are now created by the public market-scan Edge Function with the
-- service role, so they no longer require a signed-in user.
alter table public.scans alter column user_id drop not null;
