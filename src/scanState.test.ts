import { describe, expect, it } from 'vitest';
import { initialScanState, scanReducer, type Vacancy } from './scanState';

const vacancy = (id: string, scanId = 'scan-1'): Vacancy => ({
  id,
  scan_id: scanId,
  title: `Vacante ${id}`,
  company: null,
  salary_min: null,
  salary_max: null,
  modality: null,
  location: null,
  skills: ['Excel'],
  url: null,
});

describe('scanReducer', () => {
  const scanning = scanReducer(initialScanState, { type: 'start', scanId: 'scan-1' });

  it('adds a vacancy when a Realtime INSERT arrives', () => {
    const next = scanReducer(scanning, { type: 'vacancies', rows: [vacancy('a')] });
    expect(next.vacancies.map((v) => v.id)).toEqual(['a']);
    expect(next.status).toBe('scanning');
  });

  it('ignores duplicates and rows from other scans', () => {
    let next = scanReducer(scanning, { type: 'vacancies', rows: [vacancy('a')] });
    next = scanReducer(next, { type: 'vacancies', rows: [vacancy('a'), vacancy('b', 'other')] });
    expect(next.vacancies).toHaveLength(1);
  });

  it('starting a new scan clears the previous one', () => {
    const done = scanReducer(
      scanReducer(scanning, { type: 'vacancies', rows: [vacancy('a')] }),
      { type: 'finished', source: 'occ' },
    );
    const restarted = scanReducer(done, { type: 'start', scanId: 'scan-2' });
    expect(restarted).toMatchObject({ status: 'scanning', scanId: 'scan-2', vacancies: [], source: null });
  });

  it('records failures', () => {
    const failed = scanReducer(scanning, { type: 'failed', message: 'OCC no respondió' });
    expect(failed).toMatchObject({ status: 'error', error: 'OCC no respondió' });
  });
});
