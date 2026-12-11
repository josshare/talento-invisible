// market-scan: fetches live OCC Mundial vacancies through Apify for one scan
// and stores them in public.vacancies. Clients receive rows over Realtime.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { normalizeOccJob, type VacancyRow } from '../_shared/normalize.ts';

const ACTOR = 'corvuslab~occ-mundial-jobs-scraper';
const MAX_RESULTS = 20;
// Free-tier Edge Functions stop at ~150 s; Apify gets 60 s plus a margin.
const APIFY_TIMEOUT_S = 60;
const SPEND_CAP_USD = 0.1;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

// Escape LIKE wildcards so the cache lookup matches the search literally.
const literal = (value: string) => value.replace(/[\\%_]/g, '\\$&');

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, 'Content-Type': 'application/json' },
  });

async function fetchOcc(query: string, location: string, token: string) {
  const url =
    `https://api.apify.com/v2/acts/${ACTOR}/run-sync-get-dataset-items` +
    `?timeout=${APIFY_TIMEOUT_S}&maxTotalChargeUsd=${SPEND_CAP_USD}`;
  const response = await fetch(url, {
    method: 'POST',
    signal: AbortSignal.timeout((APIFY_TIMEOUT_S + 15) * 1000),
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      query,
      location,
      maxResults: MAX_RESULTS,
      descriptionFormat: 'text',
      descriptionMaxLength: 1500,
    }),
  });
  if (!response.ok) throw new Error(`Apify responded ${response.status}`);
  const items = await response.json();
  if (!Array.isArray(items)) throw new Error('Apify returned an unexpected payload');
  return items.slice(0, MAX_RESULTS) as Record<string, unknown>[];
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'Usa POST.' }, 405);

  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const admin = createClient(supabaseUrl, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false },
  });

  const jwt = req.headers.get('Authorization')?.replace(/^Bearer /i, '') ?? '';
  const { data: userData, error: userError } = await admin.auth.getUser(jwt);
  if (userError || !userData.user) return json({ error: 'Sesión no válida.' }, 401);

  let scanId: unknown;
  try {
    ({ scan_id: scanId } = await req.json());
  } catch {
    return json({ error: 'El cuerpo debe ser JSON.' }, 400);
  }
  if (typeof scanId !== 'string' || !UUID.test(scanId)) {
    return json({ error: 'scan_id no es válido.' }, 400);
  }

  // Query and location come from the stored scan, which the database already
  // validated, so the caller cannot inject a different search.
  const { data: scan } = await admin
    .from('scans')
    .select('id, user_id, query, location')
    .eq('id', scanId)
    .maybeSingle();
  if (!scan || scan.user_id !== userData.user.id) {
    return json({ error: 'No encontramos esa búsqueda.' }, 404);
  }

  let rows: VacancyRow[] = [];
  let source: 'occ' | 'cache' = 'occ';
  const token = Deno.env.get('APIFY_TOKEN');
  try {
    if (!token) throw new Error('APIFY_TOKEN is not set');
    const items = await fetchOcc(scan.query, scan.location, token);
    rows = items.map((item) => normalizeOccJob(item, scan.id));
  } catch (error) {
    console.error('OCC fetch failed, trying cache:', error);
  }

  if (rows.length === 0) {
    source = 'cache';
    const { data: previous } = await admin
      .from('scans')
      .select('id, vacancies!inner(id)')
      .ilike('query', literal(scan.query))
      .ilike('location', literal(scan.location))
      .neq('id', scan.id)
      .order('created_at', { ascending: false })
      .limit(1);
    const previousId = previous?.[0]?.id;
    if (previousId) {
      const { data: cached } = await admin
        .from('vacancies')
        .select('occ_id, title, company, salary_min, salary_max, modality, location, skills, url')
        .eq('scan_id', previousId)
        .limit(MAX_RESULTS);
      rows = (cached ?? []).map((row) => ({ ...row, scan_id: scan.id }));
    }
  }

  if (rows.length === 0) {
    return json({ error: 'OCC no respondió y no hay vacantes guardadas para esta búsqueda.' }, 502);
  }

  const { error: insertError } = await admin.from('vacancies').insert(rows);
  if (insertError) {
    console.error('Insert failed:', insertError);
    return json({ error: 'No pudimos guardar las vacantes.' }, 500);
  }

  return json({ count: rows.length, source });
});
