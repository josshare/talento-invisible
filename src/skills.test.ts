import { describe, expect, it } from 'vitest';
import {
  aggregateDemand,
  extractSkills,
  matchProfile,
} from '../supabase/functions/_shared/skills.ts';
import { normalizeOccJob } from '../supabase/functions/_shared/normalize.ts';
import sample from './fixtures/occ-sample.json';

describe('extractSkills', () => {
  it('ignores accents and case', () => {
    expect(extractSkills('LOGÍSTICA de ENVIOS')).toContain('Logística');
    expect(extractSkills('logistica')).toContain('Logística');
  });

  it('maps synonyms to one skill without duplicates', () => {
    const skills = extractSkills('Manejo stock, almacén y existencias del inventario');
    expect(skills.filter((s) => s === 'Inventario')).toHaveLength(1);
  });

  it('detects everyday experience', () => {
    const skills = extractSkills(
      'Recibo pedidos por WhatsApp, llevo el inventario y organizo las entregas del negocio familiar.',
    );
    expect(skills).toEqual(
      expect.arrayContaining(['Atención al cliente', 'Inventario', 'Logística']),
    );
  });

  it('handles empty and null text', () => {
    expect(extractSkills('')).toEqual([]);
    expect(extractSkills(null)).toEqual([]);
  });

  it('does not match words inside other words', () => {
    expect(extractSkills('excelente actitud')).not.toContain('Excel');
  });
});

describe('aggregateDemand', () => {
  it('counts how many vacancies mention each skill', () => {
    const demand = aggregateDemand([
      { skills: ['Excel', 'Inventario'] },
      { skills: ['Excel'] },
      { skills: [] },
    ]);
    expect(demand[0]).toEqual({ skill: 'Excel', count: 2, total: 3 });
    expect(demand.find((d) => d.skill === 'Inventario')?.count).toBe(1);
  });
});

describe('matchProfile', () => {
  const demand = [
    { skill: 'Excel', count: 6, total: 10 },
    { skill: 'Inventario', count: 4, total: 10 },
  ];

  it('returns 0% with no matching skills', () => {
    expect(matchProfile([], demand).coveragePct).toBe(0);
  });

  it('returns 100% when all demanded skills are covered', () => {
    expect(matchProfile(['Excel', 'Inventario'], demand).coveragePct).toBe(100);
  });

  it('weights coverage by demand frequency', () => {
    const result = matchProfile(['Excel'], demand);
    expect(result.coveragePct).toBe(60);
    expect(result.matched.map((d) => d.skill)).toEqual(['Excel']);
    expect(result.missing.map((d) => d.skill)).toEqual(['Inventario']);
  });

  it('returns 0% when there is no demand', () => {
    expect(matchProfile(['Excel'], []).coveragePct).toBe(0);
  });
});

describe('normalizeOccJob', () => {
  it('keeps nullable fields as null and extracts skills', () => {
    const job = normalizeOccJob(sample[3], 'scan-1');
    expect(job.company).toBe('Distribuidora Centro');
    expect(job.salary_min).toBe(16000);
    expect(job.skills).toContain('Inventario');

    const sparse = normalizeOccJob(sample[2], 'scan-1');
    expect(sparse.company).toBeNull();
    expect(sparse.modality).toBeNull();
    expect(sparse.skills).toEqual(expect.arrayContaining(['Compras y proveedores', 'Facturación']));
  });

  it('survives a record with almost nothing', () => {
    const job = normalizeOccJob({}, 'scan-1');
    expect(job.title).toBe('Vacante sin título');
    expect(job.skills).toEqual([]);
    expect(job.scan_id).toBe('scan-1');
  });
});
