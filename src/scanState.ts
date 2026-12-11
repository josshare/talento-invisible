export type Vacancy = {
  id: string;
  scan_id: string;
  title: string;
  company: string | null;
  salary_min: number | null;
  salary_max: number | null;
  modality: string | null;
  location: string | null;
  skills: string[];
  url: string | null;
};

export type ScanState = {
  status: 'idle' | 'scanning' | 'done' | 'error';
  scanId: string | null;
  vacancies: Vacancy[];
  source: 'occ' | 'cache' | null;
  error: string | null;
};

export type ScanAction =
  | { type: 'start'; scanId: string | null }
  | { type: 'vacancies'; rows: Vacancy[] }
  | { type: 'finished'; source: 'occ' | 'cache' }
  | { type: 'failed'; message: string };

export const initialScanState: ScanState = {
  status: 'idle',
  scanId: null,
  vacancies: [],
  source: null,
  error: null,
};

export function scanReducer(state: ScanState, action: ScanAction): ScanState {
  switch (action.type) {
    case 'start':
      return { ...initialScanState, status: 'scanning', scanId: action.scanId };
    case 'vacancies': {
      // Realtime events and the final fetch can deliver the same rows twice.
      const rows = action.rows.filter((row) => row.scan_id === state.scanId);
      const known = new Set(state.vacancies.map((v) => v.id));
      const fresh = rows.filter((row) => !known.has(row.id));
      return fresh.length ? { ...state, vacancies: [...state.vacancies, ...fresh] } : state;
    }
    case 'finished':
      return { ...state, status: 'done', source: action.source };
    case 'failed':
      return { ...state, status: 'error', error: action.message };
  }
}
