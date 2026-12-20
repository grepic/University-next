import { sectionByType, SLIDE_SECTION, STAT_SECTION, ALERT_SECTION } from './sections';
import type { FormDef, FormField, Item, QuickLink, Section } from './types';

/**
 * Demo content files: the same JSON that fills the WordPress starter (wp uni demo)
 * and the Drupal starter (drush uni:demo) can feed this frontend directly with
 * UNI_DEMO_FILE, so a client sees their site before a CMS is set up.
 * Format: uni-core/includes/Demo.php in uni-wordpress.
 */
export interface DemoItem {
  type: string;
  title: string;
  slug?: string;
  summary?: string;
  body?: string;
  status?: string;
  fields?: Record<string, unknown>;
  terms?: Record<string, string[]>;
}

export interface DemoFile {
  site?: { name?: string; tagline?: string; description?: string };
  features?: string[];
  quick_links?: QuickLink[];
  items?: DemoItem[];
}

export interface DemoContent {
  items: Map<string, Item[]>;
  forms: Map<string, FormDef & { track: boolean; creates: string }>;
  bookings: Array<{ facility: string; start: string; end: string }>;
  quickLinks: QuickLink[];
  site: { name: string; tagline: string; description: string };
}

export function slugOf(item: { slug?: string; title?: string }): string {
  const s = (item.slug || item.title || '').replace(/[^A-Za-z0-9]+/g, '-').toLowerCase().replace(/^-|-$/g, '');
  return s || 'item';
}

/** "@city-hall" points to the item with that slug. */
export function refOf(value: unknown): string | null {
  return typeof value === 'string' && /^@[a-z0-9-]+$/.test(value) ? value.slice(1) : null;
}

/** Relative dates ("today+3 18:30", "today-10") as wall-clock "YYYY-MM-DD[THH:MM]" in the site's time zone. */
export function when(value: unknown, now: Date, timeZone: string): unknown {
  if (typeof value !== 'string') return value;
  const m = /^today(?:([+-])(\d{1,4}))?(?:\s+(\d{1,2}):(\d{2}))?$/.exec(value.trim());
  if (!m) return value;
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
  const base = new Date(`${parts}T00:00:00Z`);
  const days = m[2] ? Number(m[2]) * (m[1] === '-' ? -1 : 1) : 0;
  const d = new Date(base.getTime() + days * 86400000).toISOString().slice(0, 10);
  return m[3] ? `${d}T${m[3].padStart(2, '0')}:${m[4]}` : d;
}

const FORM_TYPES: FormField['type'][] = ['text', 'email', 'tel', 'number', 'date', 'textarea', 'select', 'radio', 'checkbox', 'file'];

/** Form field lines "type | label | required | option 1, option 2" (same syntax as the CMS starters). */
export function parseSpec(spec: string): FormField[] {
  const out: FormField[] = [];
  const names = new Set<string>();
  for (const line of spec.split(/\r?\n/)) {
    const parts = line.split('|').map((p) => p.trim());
    const type = (parts[0] ?? '').toLowerCase() as FormField['type'];
    if (parts.length < 2 || !FORM_TYPES.includes(type) || !parts[1]) continue;
    const options = parts[3] ? parts[3].split(',').map((o) => o.trim()).filter(Boolean) : [];
    if ((type === 'select' || type === 'radio') && !options.length) continue;
    const base = parts[1].toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'field';
    let name = base;
    for (let i = 2; names.has(name); i++) name = `${base}_${i}`;
    names.add(name);
    out.push({ type, label: parts[1], name, required: (parts[2] ?? '').toLowerCase() === 'required', options });
  }
  return out;
}

/** Turns a demo file into items per section, forms, bookings and quick links. */
export function demoContent(file: DemoFile, now: Date, timeZone: string): DemoContent {
  const items = new Map<string, Item[]>();
  const forms = new Map<string, FormDef & { track: boolean; creates: string }>();
  const bookings: DemoContent['bookings'] = [];
  const list = (file.items ?? []).filter((i) => i && typeof i.type === 'string' && typeof i.title === 'string');
  const idOf = new Map<string, string>();
  list.forEach((i) => idOf.set(slugOf(i), slugOf(i)));
  const extra: Record<string, Section> = { uni_stat: STAT_SECTION, uni_slide: SLIDE_SECTION, uni_alert: ALERT_SECTION };
  for (const [n, raw] of list.entries()) {
    const slug = slugOf(raw);
    const fields: Record<string, string> = {};
    for (const [key, value] of Object.entries(raw.fields ?? {})) {
      const ref = refOf(value);
      const v = ref ? idOf.get(ref) ?? '' : when(value, now, timeZone);
      if (v === true) fields[key] = '1';
      else if (v !== false && v !== null && v !== undefined && v !== '') fields[key] = String(v);
    }
    if (raw.type === 'uni_form') {
      forms.set(slug, {
        id: slug,
        title: raw.title,
        intro: (raw.summary ?? raw.body ?? '').replace(/<[^>]+>/g, '').trim(),
        fields: parseSpec(fields.spec ?? ''),
        full: false,
        track: fields.track === '1',
        creates: fields.creates ?? '',
      });
      continue;
    }
    if (raw.type === 'uni_booking') {
      if ((raw.status ?? 'publish') === 'publish' && fields.facility) bookings.push({ facility: fields.facility, start: fields.start ?? '', end: fields.end ?? '' });
      continue;
    }
    // The demo has no sign-in: members-only and unpublished items stay out, as for a visitor.
    if ((raw.status ?? 'publish') !== 'publish' || fields.members_only === '1') continue;
    const section = sectionByType(raw.type) ?? extra[raw.type];
    if (!section && raw.type !== 'page') continue;
    const path = section?.path ?? 'pages';
    const terms = Object.values(raw.terms ?? {}).flat().map(String);
    const item: Item = {
      id: slug,
      slug,
      section: path,
      title: raw.title,
      summary: raw.summary ?? '',
      bodyHtml: raw.body ?? (raw.summary ? `<p>${raw.summary}</p>` : ''),
      published: new Date(now.getTime() - (n + 1) * 86400000).toISOString(),
      fields,
      terms,
    };
    items.set(path, [...(items.get(path) ?? []), item]);
  }
  return {
    items,
    forms,
    bookings,
    quickLinks: (file.quick_links ?? []).filter((l) => l && l.label && l.url).map((l) => ({ label: String(l.label), url: String(l.url), icon: String(l.icon ?? 'info') })),
    site: { name: file.site?.name ?? '', tagline: file.site?.tagline ?? '', description: file.site?.description ?? '' },
  };
}
