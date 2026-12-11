import { useCallback, useEffect, useReducer, useRef } from 'react';
import type { RealtimeChannel, SupabaseClient } from '@supabase/supabase-js';
import { initialScanState, scanReducer, type Vacancy } from './scanState';

async function ensureSession(client: SupabaseClient) {
  const { data } = await client.auth.getSession();
  if (data.session) return;
  const { error } = await client.auth.signInAnonymously();
  if (error) throw new Error('No pudimos iniciar tu sesión. Revisa que Anonymous Auth esté activo.');
}

async function functionError(error: unknown): Promise<string> {
  const context = (error as { context?: Response }).context;
  try {
    const body = await context?.json();
    if (body?.error) return body.error;
  } catch {
    // Fall through to the generic message.
  }
  return 'No pudimos consultar OCC. Intenta de nuevo.';
}

function subscribe(client: SupabaseClient, scanId: string, onRows: (rows: Vacancy[]) => void) {
  return new Promise<RealtimeChannel>((resolve) => {
    const channel = client
      .channel(`scan-${scanId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'vacancies', filter: `scan_id=eq.${scanId}` },
        (payload) => onRows([payload.new as Vacancy]),
      )
      .subscribe((status) => {
        // Resolve on any terminal status: the final fetch covers a failed subscription.
        if (status !== 'CLOSED') resolve(channel);
      });
  });
}

export function useMarketScan(client: SupabaseClient) {
  const [state, dispatch] = useReducer(scanReducer, initialScanState);
  const channelRef = useRef<RealtimeChannel | null>(null);

  const closeChannel = useCallback(() => {
    if (channelRef.current) client.removeChannel(channelRef.current);
    channelRef.current = null;
  }, [client]);

  useEffect(() => closeChannel, [closeChannel]);

  const run = useCallback(
    async (query: string, location: string, story: string) => {
      closeChannel();
      dispatch({ type: 'start', scanId: null });
      try {
        await ensureSession(client);
        const { data: scan, error } = await client
          .from('scans')
          .insert({ query, location, story })
          .select('id')
          .single();
        if (error || !scan) throw new Error('No pudimos guardar tu búsqueda.');

        dispatch({ type: 'start', scanId: scan.id });
        const addRows = (rows: Vacancy[]) => dispatch({ type: 'vacancies', rows });
        channelRef.current = await subscribe(client, scan.id, addRows);

        const { data, error: invokeError } = await client.functions.invoke('market-scan', {
          body: { scan_id: scan.id },
        });
        if (invokeError) throw new Error(await functionError(invokeError));

        // Safety net in case a Realtime event was missed.
        const { data: rows } = await client.from('vacancies').select('*').eq('scan_id', scan.id);
        addRows((rows ?? []) as Vacancy[]);
        dispatch({ type: 'finished', source: data?.source === 'cache' ? 'cache' : 'occ' });
      } catch (err) {
        dispatch({ type: 'failed', message: err instanceof Error ? err.message : 'Algo falló.' });
      }
    },
    [client, closeChannel],
  );

  return { state, run };
}
