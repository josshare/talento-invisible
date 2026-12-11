import { describe, expect, it } from 'vitest';
import { rankMarket, type MarketVacancy } from '../supabase/functions/_shared/rank.ts';

const job = (title: string, search_query: string, location: string | null): MarketVacancy => ({
  occ_id: title,
  search_query,
  title,
  company: null,
  salary_min: null,
  salary_max: null,
  modality: null,
  location,
  skills: [],
  url: null,
});

const pool = [
  job('Coordinador de Operaciones', 'coordinador de operaciones', 'Miguel Hidalgo, Ciudad de México'),
  job('Supervisor de Operaciones', 'coordinador de operaciones', 'Monterrey, Nuevo León'),
  job('Ejecutivo de Ventas', 'ejecutivo de ventas', 'Iztapalapa, Ciudad de México'),
  job('Auxiliar Administrativo', 'auxiliar administrativo', null),
];

describe('rankMarket', () => {
  it('ranks title matches first and ignores accents and case', () => {
    const titles = rankMarket('COORDINADOR operaciones', '', pool, 10).map((v) => v.title);
    expect(titles).toEqual(['Coordinador de Operaciones', 'Supervisor de Operaciones']);
  });

  it('filters by location when that leaves results', () => {
    const titles = rankMarket('operaciones', 'ciudad de mexico', pool, 10).map((v) => v.title);
    expect(titles).toEqual(['Coordinador de Operaciones']);
  });

  it('falls back to every location when none match', () => {
    expect(rankMarket('operaciones', 'Mérida', pool, 10)).toHaveLength(2);
  });

  it('returns nothing for unrelated or empty searches', () => {
    expect(rankMarket('astronauta', '', pool, 10)).toEqual([]);
    expect(rankMarket('de la', '', pool, 10)).toEqual([]);
  });

  it('respects the limit', () => {
    expect(rankMarket('operaciones', '', pool, 1)).toHaveLength(1);
  });
});
