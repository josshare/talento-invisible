import { useCallback, useReducer } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import { initialScanState, scanReducer, type Vacancy } from './scanState';

async function functionError(error: unknown): Promise<string> {
  const context = (error as { context?: Response }).context;
  try {
    const body = await context?.json();
    if (body?.error) return body.error;
  } catch {
    // Fall through to the generic message.
  }
  return 'No pudimos buscar vacantes. Intenta de nuevo.';
}

export function useMarketScan(client: SupabaseClient) {
  const [state, dispatch] = useReducer(scanReducer, initialScanState);

  const run = useCallback(
    async (query: string, location: string, story: string) => {
      dispatch({ type: 'start', scanId: null });
      try {
        const { data, error } = await client.functions.invoke('market-scan', {
          body: { query, location, story },
        });
        if (error) throw new Error(await functionError(error));
        const rows = (data?.vacancies ?? []) as Vacancy[];
        dispatch({ type: 'start', scanId: data.scan_id });
        dispatch({ type: 'vacancies', rows });
        dispatch({ type: 'finished' });
      } catch (err) {
        dispatch({ type: 'failed', message: err instanceof Error ? err.message : 'Algo falló.' });
      }
    },
    [client],
  );

  return { state, run };
}
