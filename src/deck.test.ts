import { describe, expect, it } from 'vitest';
import { buildDeck } from './deck';

const vacancies = [
  { skills: ['Excel', 'Inventario'] },
  { skills: ['Excel', 'Ventas'] },
  { skills: ['Inventario'] },
  { skills: ['Excel'] },
];
const student = ['Inventario'];

describe('buildDeck', () => {
  it('puts owned skills first so the gold span starts at the student', () => {
    const { slots } = buildDeck(student, vacancies, vacancies.length);
    expect(slots.map((s) => s.skill)).toEqual(['Inventario', 'Excel', 'Ventas']);
    expect(slots.map((s) => s.owned)).toEqual([true, false, false]);
  });

  it('keeps slot order and size stable while vacancies drip in', () => {
    const early = buildDeck(student, vacancies, 1);
    const late = buildDeck(student, vacancies, vacancies.length);
    expect(early.slots.map((s) => [s.skill, s.count])).toEqual(late.slots.map((s) => [s.skill, s.count]));
    expect(early.slots.find((s) => s.skill === 'Excel')?.fill).toBeCloseTo(1 / 3);
    expect(late.slots.every((s) => s.fill === 1)).toBe(true);
  });

  it('live coverage only climbs and ends at the final coverage', () => {
    const steps = [0, 1, 2, 3, 4].map((n) => buildDeck(student, vacancies, n).livePct);
    expect(steps).toEqual([...steps].sort((a, b) => a - b));
    expect(steps[0]).toBe(0);
    expect(steps[4]).toBe(buildDeck(student, vacancies, 4).final.coveragePct);
  });

  it('confirms a skill once a revealed vacancy asks for it', () => {
    expect(buildDeck(student, vacancies, 2).confirmed.has('Inventario')).toBe(true);
    expect(buildDeck(student, vacancies, 2).confirmed.has('Ventas')).toBe(true);
    expect(buildDeck(student, vacancies, 1).confirmed.has('Ventas')).toBe(false);
  });

  it('handles no vacancies', () => {
    expect(buildDeck(student, [], 0)).toMatchObject({ slots: [], livePct: 0 });
  });
});
