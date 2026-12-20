import type { Item } from './types';

/** Audiences in menu order; the same default terms as the CMS (uni-audiences / uni_audiences). */
export const AUDIENCES = [
  'Future students',
  'Transfer students',
  'Graduate students',
  'Adult learners',
  'Military & veterans',
  'International students',
  'Current students',
  'Parents & families',
  'Alumni',
  'Faculty & staff',
  'Visitors',
];

export function audienceSlug(name: string): string {
  return name.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

export function audienceBySlug(slug: string): string | undefined {
  return AUDIENCES.find((a) => audienceSlug(a) === slug);
}

export interface ProgramFilters {
  q?: string;
  level?: string;
  format?: string;
  area?: string;
}

/** Degrees matching the program finder: keyword in title or summary, level, format and an area or college term. */
export function findPrograms(items: Item[], f: ProgramFilters): Item[] {
  const q = (f.q ?? '').trim().toLowerCase();
  return items.filter((i) =>
    (!q || i.title.toLowerCase().includes(q) || i.summary.toLowerCase().includes(q))
    && (!f.level || i.fields.level === f.level)
    && (!f.format || i.fields.format === f.format)
    && (!f.area || i.terms.includes(f.area)),
  );
}

/** Values present on the items, for filter menus. */
export function optionsOf(items: Item[], key: 'level' | 'format'): string[] {
  return [...new Set(items.map((i) => i.fields[key]).filter(Boolean))].sort();
}

export function areasOf(items: Item[]): string[] {
  return [...new Set(items.flatMap((i) => i.terms).filter((t) => !AUDIENCES.includes(t)))].sort((a, b) => a.localeCompare(b));
}

export const LEVEL_LABELS: Record<string, string> = {
  certificate: 'Certificate', associate: 'Associate', bachelor: "Bachelor's", master: "Master's",
  doctoral: 'Doctoral', professional: 'Professional (JD, MD)', joint: 'Joint degree',
};

export const FORMAT_LABELS: Record<string, string> = { on_campus: 'On campus', online: 'Online', hybrid: 'Hybrid' };

/** A checkbox or boolean field from either CMS. */
export function isOn(v: string | undefined): boolean {
  return v === '1' || v === 'true' || v === 'Yes';
}
