// market-scan: picks real OCC Mundial vacancies from the market_vacancies
// snapshot for one scan and copies them into public.vacancies. Clients
// receive the rows over Realtime.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { rankMarket } from '../_shared/rank.ts';

const MAX_RESULTS = 20;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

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

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'Usa POST.' }, 405);

  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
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

  const { data: pool, error: poolError } = await admin
    .from('market_vacancies')
    .select('occ_id, search_query, title, company, salary_min, salary_max, modality, location, skills, url')
    .limit(2000);
  if (poolError) {
    console.error('Market read failed:', poolError);
    return json({ error: 'No pudimos leer las vacantes.' }, 500);
  }

  const picked = rankMarket(scan.query, scan.location, pool ?? [], MAX_RESULTS);
  if (picked.length === 0) {
    return json(
      { error: 'Todavía no tenemos vacantes de OCC para ese puesto. Prueba con otro nombre de puesto.' },
      404,
    );
  }

  const rows = picked.map(({ search_query: _query, ...vacancy }) => ({ ...vacancy, scan_id: scan.id }));
  const { error: insertError } = await admin.from('vacancies').insert(rows);
  if (insertError) {
    console.error('Insert failed:', insertError);
    return json({ error: 'No pudimos guardar las vacantes.' }, 500);
  }

  return json({ count: rows.length });
});
