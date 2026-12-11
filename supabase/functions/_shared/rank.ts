import { normalizeText } from './skills.ts';

export type MarketVacancy = {
  occ_id: string | null;
  search_query: string;
  title: string;
  company: string | null;
  salary_min: number | null;
  salary_max: number | null;
  modality: string | null;
  location: string | null;
  skills: string[];
  url: string | null;
};

const STOPWORDS = new Set(['de', 'del', 'la', 'el', 'los', 'las', 'en', 'y', 'a', 'para', 'con']);

const words = (text: string) =>
  normalizeText(text)
    .split(' ')
    .filter((w) => w.length > 2 && !STOPWORDS.has(w));

// Picks the market vacancies that best match a job search. Title words count
// double; the location filter only applies when it leaves results.
export function rankMarket(
  query: string,
  location: string,
  pool: MarketVacancy[],
  limit: number,
): MarketVacancy[] {
  const terms = words(query);
  if (terms.length === 0) return [];

  const scored = pool
    .map((v) => {
      const title = ` ${normalizeText(v.title)} `;
      const search = ` ${normalizeText(v.search_query)} `;
      const score = terms.reduce(
        (sum, t) => sum + (title.includes(` ${t} `) ? 2 : 0) + (search.includes(` ${t} `) ? 1 : 0),
        0,
      );
      return { v, score };
    })
    .filter((s) => s.score > 0);

  const place = normalizeText(location);
  const local = place ? scored.filter((s) => normalizeText(s.v.location ?? '').includes(place)) : [];
  const chosen = local.length > 0 ? local : scored;

  return chosen
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((s) => s.v);
}
