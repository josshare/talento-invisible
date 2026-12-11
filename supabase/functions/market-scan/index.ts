// market-scan: records a search and returns the real OCC Mundial vacancies
// from the market_vacancies snapshot that best match it. Public endpoint: it
// only reads public job data and writes one validated scans row per call.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { rankMarket } from '../_shared/rank.ts';

const MAX_RESULTS = 20;

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, 'Content-Type': 'application/json' },
  });

const field = (value: unknown, max: number) => (typeof value === 'string' ? value.trim().slice(0, max) : '');

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'Usa POST.' }, 405);

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return json({ error: 'El cuerpo debe ser JSON.' }, 400);
  }
  const query = field(body.query, 80);
  const location = field(body.location, 80);
  const story = field(body.story, 2000);
  if (query.length < 2) return json({ error: 'Escribe el puesto que quieres.' }, 400);

  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false },
  });

  const { data: scan, error: scanError } = await admin
    .from('scans')
    .insert({ query, location, story })
    .select('id')
    .single();
  if (scanError || !scan) {
    console.error('Scan insert failed:', scanError);
    return json({ error: 'No pudimos guardar tu búsqueda.' }, 500);
  }

  const { data: pool, error: poolError } = await admin
    .from('market_vacancies')
    .select('occ_id, search_query, title, company, salary_min, salary_max, modality, location, skills, url')
    .limit(2000);
  if (poolError) {
    console.error('Market read failed:', poolError);
    return json({ error: 'No pudimos leer las vacantes.' }, 500);
  }

  const picked = rankMarket(query, location, pool ?? [], MAX_RESULTS);
  if (picked.length === 0) {
    return json(
      {
        error:
          'Todavía no tenemos vacantes de OCC para ese puesto. Prueba con coordinador de operaciones, auxiliar administrativo o ejecutivo de ventas.',
      },
      404,
    );
  }

  const vacancies = picked.map(({ search_query: _query, occ_id, ...vacancy }, i) => ({
    ...vacancy,
    id: occ_id ?? `v${i}`,
    scan_id: scan.id,
  }));
  return json({ scan_id: scan.id, vacancies });
});
