import { toInstant } from '../dates';
import type { Alert, Busy, FormDef, FormField, FormFiles, FormResult, Item, ListOptions, QuickLink, Redirect, RequestStatus, Section } from '../types';

export type FetchFn = (input: string, init?: RequestInit & { next?: { revalidate?: number } }) => Promise<Response>;

export interface SourceOptions {
  baseUrl: string;
  fetch?: FetchFn;
  revalidate?: number;
  timeZone?: string;
  /** Language to read content in; the CMS default language when empty or equal to defaultLang. */
  lang?: string;
  defaultLang?: string;
}

/** The language a source should ask for, or '' for the CMS default. */
export function otherLang(options: SourceOptions): string {
  const l = options.lang ?? '';
  return /^[a-z]{2}$/.test(l) && l !== (options.defaultLang ?? 'en') ? l : '';
}

/** Checkbox values: WordPress stores "1", Drupal sends true. */
export function flagValue(v: unknown): string {
  return v === true || v === 1 || v === '1' || v === 'true' ? '1' : '';
}

/** Applies the "upcoming" filter and the section's sort order. */
export function arrange(items: Item[], section: Section, options: ListOptions, timeZone: string): Item[] {
  const now = options.now ?? new Date();
  // A quote is shown only when the person agreed to have it published with their name.
  if (section.path === 'testimonials') items = items.filter((i) => i.fields.consent === '1');
  const key = section.dateField;
  const when = (item: Item): number | null => {
    const raw = key === 'published' || !key ? item.published : item.fields[key];
    return toInstant(raw, timeZone)?.getTime() ?? null;
  };
  let out = items;
  const upcoming = options.upcoming ?? section.upcoming ?? false;
  if (section.order) {
    const { field, dir } = section.order;
    const sign = dir === 'asc' ? 1 : -1;
    if (section.fields[field]?.type === 'number') {
      const n = (i: Item) => Number(i.fields[field] ?? 0) || 0;
      out = [...out].sort((a, b) => sign * (n(a) - n(b)) || a.title.localeCompare(b.title));
    } else {
      // Text order: titles, or course numbers like "LAW 5000".
      const v = (i: Item) => (field === 'title' ? i.title : i.fields[field] ?? '');
      out = [...out].sort((a, b) => sign * v(a).localeCompare(v(b), 'en', { numeric: true }) || a.title.localeCompare(b.title));
    }
  } else if (upcoming && key) {
    const until = section.until;
    const ends = (i: Item): number | null => {
      if (!until || !i.fields[until]) return when(i);
      // A date without a time ends at the end of that day.
      const raw = i.fields[until];
      return toInstant(/^\d{4}-\d{2}-\d{2}$/.test(raw) ? `${raw}T23:59` : raw, timeZone)?.getTime() ?? when(i);
    };
    out = out.filter((i) => {
      const t = ends(i);
      return t !== null && t >= now.getTime();
    });
    out = [...out].sort((a, b) => (when(a) ?? 0) - (when(b) ?? 0));
  } else if (key) {
    out = [...out].sort((a, b) => (when(b) ?? 0) - (when(a) ?? 0));
  } else {
    out = [...out].sort((a, b) => a.title.localeCompare(b.title));
  }
  return options.limit ? out.slice(0, options.limit) : out;
}

export async function getJson<T>(fetchFn: FetchFn, url: string, revalidate: number): Promise<T | null> {
  try {
    const res = await fetchFn(url, { headers: { Accept: 'application/json' }, next: { revalidate } });
    if (!res.ok) {
      if (res.status !== 404) console.error(`[university-next] ${res.status} from ${url}`);
      return null;
    }
    return (await res.json()) as T;
  } catch (err) {
    console.error(`[university-next] request failed: ${url}`, err);
    return null;
  }
}

/** Alerts that have not expired, most severe first. */
export function activeAlerts(items: Item[], now: Date, timeZone: string, toInstantFn = toInstant): Alert[] {
  const rank = { emergency: 0, warning: 1, info: 2 } as const;
  return items
    .filter((i) => {
      const exp = toInstantFn(i.fields.expires, timeZone);
      return !exp || exp.getTime() > now.getTime();
    })
    .map((i) => ({
      title: i.title,
      severity: (['emergency', 'warning', 'info'].includes(i.fields.severity) ? i.fields.severity : 'info') as Alert['severity'],
      link: i.fields.link || undefined,
    }))
    .sort((a, b) => rank[a.severity] - rank[b.severity]);
}

/** Posts JSON to the CMS and maps its { ok, errors } answer. */
export async function postJson(fetchFn: FetchFn, url: string, body: unknown): Promise<{ ok: boolean; errors: Record<string, string> }> {
  try {
    const res = await fetchFn(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(body),
      cache: 'no-store',
    });
    const data = (await res.json().catch(() => ({}))) as { ok?: boolean; errors?: Record<string, string> };
    if (res.status === 429) return { ok: false, errors: { form: 'too_many' } };
    return { ok: !!data.ok && res.ok, errors: data.errors ?? (res.ok ? {} : { form: 'failed' }) };
  } catch {
    return { ok: false, errors: { form: 'failed' } };
  }
}

/** Normalises a CMS form definition (same JSON from WordPress and Drupal). */
export function toFormDef(raw: unknown): FormDef | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  if (r.id === undefined || !Array.isArray(r.fields)) return null;
  const types = ['text', 'email', 'tel', 'number', 'date', 'textarea', 'select', 'radio', 'checkbox', 'file'];
  const fields = (r.fields as Array<Record<string, unknown>>)
    .filter((f) => types.includes(String(f.type)) && /^[a-z0-9_]+$/.test(String(f.name)))
    .map((f) => ({
      type: String(f.type) as FormField['type'],
      label: String(f.label ?? ''),
      name: String(f.name),
      required: !!f.required,
      options: Array.isArray(f.options) ? f.options.map(String) : [],
    }));
  return { id: String(r.id), title: String(r.title ?? ''), intro: String(r.intro ?? ''), fields, full: !!r.full };
}

/** Sends form values (JSON) or values with files (multipart: "values" as JSON, files as "file_<field>") to the CMS form API. */
export async function sendForm(fetchFn: FetchFn, url: string, values: Record<string, string>, files: FormFiles = {}, context = ''): Promise<FormResult> {
  try {
    const withFiles = Object.keys(files).length > 0;
    let body: BodyInit;
    const headers: Record<string, string> = { Accept: 'application/json' };
    if (withFiles) {
      const fd = new FormData();
      fd.set('values', JSON.stringify(values));
      if (context) fd.set('context', context);
      for (const [name, file] of Object.entries(files)) fd.set(`file_${name}`, file, file.name ?? name);
      body = fd;
    } else {
      headers['Content-Type'] = 'application/json';
      body = JSON.stringify(context ? { values, context } : { values });
    }
    const res = await fetchFn(url, { method: 'POST', headers, body, cache: 'no-store' });
    const data = (await res.json().catch(() => ({}))) as { ok?: boolean; errors?: Record<string, string>; message?: string; ref?: string };
    if (res.status === 429) return { ok: false, errors: { form: 'too_many' } };
    return { ok: !!data.ok && res.ok, errors: data.errors ?? (res.ok ? {} : { form: 'failed' }), message: data.message, ref: typeof data.ref === 'string' && /^\d{1,10}-[A-Z0-9]{4}$/.test(data.ref) ? data.ref : undefined };
  } catch {
    return { ok: false, errors: { form: 'failed' } };
  }
}

/** Reference numbers look like "1234-K7QF". */
export function isRef(ref: string): boolean {
  return /^\d{1,10}-[A-Za-z0-9]{4}$/.test(ref.trim());
}

/** Normalises a request status answer (same JSON from WordPress and Drupal). */
export function toStatus(raw: unknown): RequestStatus | null {
  const r = raw as Record<string, unknown> | null;
  if (!r || typeof r.ref !== 'string' || typeof r.status !== 'string') return null;
  return {
    ref: r.ref,
    status: r.status,
    label: String(r.label ?? r.status),
    form: String(r.form ?? ''),
    submitted: String(r.submitted ?? ''),
    updated: String(r.updated ?? ''),
  };
}

/** Busy times of a facility. */
export function toBusy(raw: unknown): Busy[] {
  const list = (raw as { busy?: unknown } | null)?.busy;
  if (!Array.isArray(list)) return [];
  return list
    .map((b) => ({ start: String((b as Busy).start ?? ''), end: String((b as Busy).end ?? '') }))
    .filter((b) => /^\d{4}-\d{2}-\d{2}/.test(b.start));
}

/** Quick links from the CMS: site-relative or https addresses only. */
export function toQuickLinks(raw: unknown): QuickLink[] {
  const list = Array.isArray(raw) ? raw : (raw as { links?: unknown } | null)?.links;
  if (!Array.isArray(list)) return [];
  return list
    .map((l) => ({ label: String((l as QuickLink).label ?? ''), url: String((l as QuickLink).url ?? ''), icon: String((l as QuickLink).icon ?? 'info') }))
    .filter((l) => l.label && (/^\/(?!\/)/.test(l.url) || /^https:\/\//.test(l.url)));
}

/** Reads a redirect answer; only site-relative paths and https addresses are followed. */
export function toRedirect(raw: unknown): Redirect | null {
  const r = raw as { target?: unknown; code?: unknown } | null;
  const target = typeof r?.target === 'string' ? r.target : '';
  if (!(/^\/(?!\/)/.test(target) || /^https:\/\//.test(target))) return null;
  const code = Number(r?.code);
  return { target, code: [301, 302, 307, 308].includes(code) ? code : 301 };
}
