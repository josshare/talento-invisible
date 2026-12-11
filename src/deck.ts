import { aggregateDemand, matchProfile, type Demand, type Match } from '../supabase/functions/_shared/skills.ts';

export type Slot = Demand & { owned: boolean; fill: number };

export type Deck = {
  slots: Slot[];
  livePct: number;
  final: Match;
  confirmed: Set<string>;
};

// Lays out the bridge. Slots are sized by the final demand so they never move
// while vacancies drip in; each plank only grows (fill 0..1). Owned skills sit
// on the student's side, so the gold span equals the coverage percentage.
export function buildDeck(studentSkills: string[], all: { skills: string[] | null }[], shown: number): Deck {
  const finalDemand = aggregateDemand(all);
  const liveDemand = aggregateDemand(all.slice(0, shown));
  const live = new Map(liveDemand.map((d) => [d.skill, d.count]));
  const owned = new Set(studentSkills);

  const slots = [
    ...finalDemand.filter((d) => owned.has(d.skill)),
    ...finalDemand.filter((d) => !owned.has(d.skill)),
  ].map((d) => ({ ...d, owned: owned.has(d.skill), fill: (live.get(d.skill) ?? 0) / d.count }));

  // Measured against the final weight so the number only ever climbs.
  const weight = finalDemand.reduce((sum, d) => sum + d.count, 0);
  const coveredLive = slots.filter((s) => s.owned).reduce((sum, s) => sum + (live.get(s.skill) ?? 0), 0);

  return {
    slots,
    livePct: weight === 0 ? 0 : Math.round((coveredLive / weight) * 100),
    final: matchProfile(studentSkills, finalDemand),
    confirmed: new Set(liveDemand.map((d) => d.skill)),
  };
}
