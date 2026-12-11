import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { aggregateDemand, matchProfile } from '../supabase/functions/_shared/skills.ts';
import { normalizeOccJob } from '../supabase/functions/_shared/normalize.ts';
import { Bridge } from './Bridge';
import type { Vacancy } from './scanState';
import sample from './fixtures/occ-sample.json';

const vacancies: Vacancy[] = sample.map((raw, i) => ({ ...normalizeOccJob(raw, 'scan-1'), id: `v${i}` }));

describe('Bridge', () => {
  it('shows the coverage computed by matchProfile', () => {
    const studentSkills = ['Inventario', 'Logística', 'Atención al cliente'];
    const expected = matchProfile(studentSkills, aggregateDemand(vacancies)).coveragePct;

    render(<Bridge studentSkills={studentSkills} vacancies={vacancies} status="done" />);

    expect(expected).toBeGreaterThan(0);
    expect(screen.getByTestId('coverage').textContent).toContain(`${expected}%`);
    expect(screen.getByText('Coordinador de Operaciones')).toBeTruthy();
  });

  it('shows the searching state before vacancies arrive', () => {
    render(<Bridge studentSkills={[]} vacancies={[]} status="scanning" />);
    expect(screen.getByText('Buscando vacantes de OCC…')).toBeTruthy();
  });
});
