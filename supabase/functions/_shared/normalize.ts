import { extractSkills } from './skills.ts';

export type VacancyRow = {
  scan_id: string;
  occ_id: string | null;
  title: string;
  company: string | null;
  salary_min: number | null;
  salary_max: number | null;
  modality: string | null;
  location: string | null;
  skills: string[];
  url: string | null;
};

const text = (value: unknown, max = 300): string | null =>
  typeof value === 'string' && value.trim() ? value.trim().slice(0, max) : null;

const integer = (value: unknown): number | null =>
  typeof value === 'number' && Number.isFinite(value) ? Math.round(value) : null;

const httpsUrl = (value: unknown): string | null => {
  const candidate = text(value, 500);
  return candidate && candidate.startsWith('https://') ? candidate : null;
};

// Turns one record from the OCC Apify Actor into a row for the vacancies table.
export function normalizeOccJob(raw: Record<string, unknown>, scanId: string): VacancyRow {
  const title = text(raw.title) ?? 'Vacante sin título';
  const description = text(raw.description, 4000) ?? '';
  return {
    scan_id: scanId,
    occ_id: raw.id == null ? null : String(raw.id).slice(0, 50),
    title,
    company: text(raw.company),
    salary_min: integer(raw.salaryMin),
    salary_max: integer(raw.salaryMax),
    modality: text(raw.workModality, 50),
    location: text(raw.location),
    skills: extractSkills(`${title} ${description}`),
    url: httpsUrl(raw.url),
  };
}
