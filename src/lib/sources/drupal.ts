import { plainText } from '../html';
import { ALERT_SECTION, PAGE_SECTION, sectionByType } from '../sections';
import type { Alert, Busy, FormDef, FormFiles, FormResult, Item, ListOptions, QuickLink, Redirect, RequestStatus, SearchHit, Section, Source } from '../types';
import { activeAlerts, arrange, flagValue, getJson, otherLang, postJson, sendForm, isRef, toBusy, toFormDef, toQuickLinks, toRedirect, toStatus, type FetchFn, type SourceOptions } from './common';

interface Ref {
  type: string;
  id: string;
  meta?: { drupal_internal__target_id?: number; alt?: string };
}

interface JsonApiResource {
  type: string;
  id: string;
  attributes: Record<string, unknown>;
  relationships?: Record<string, { data: Ref | Ref[] | null }>;
}

interface JsonApiDocument {
  data: JsonApiResource[];
  included?: JsonApiResource[];
}

interface DrupalSearch {
  results?: Array<{ id: number; title: string; url: string; type: string; summary?: string }>;
}

/** Field machine name used by uni_core's ModelManager. */
export function drupalField(type: string, key: string): string {
  return `field_${type.replace(/^uni_/, '')}_${key}`.slice(0, 32);
}

export function drupalVocabField(vid: string): string {
  return `field_${vid.replace(/^uni_/, '')}`.slice(0, 32);
}

/** Reads Drupal core JSON:API plus uni_search's /api/uni/search. */
export class DrupalSource implements Source {
  readonly name = 'drupal';
  private readonly base: string;
  private readonly fetchFn: FetchFn;
  private readonly revalidate: number;
  private readonly timeZone: string;

  constructor(options: SourceOptions) {
    this.base = options.baseUrl.replace(/\/+$/, '');
    this.fetchFn = options.fetch ?? fetch;
    this.revalidate = options.revalidate ?? 300;
    this.timeZone = options.timeZone ?? 'UTC';
    // Drupal serves translations under the language prefix: /es/jsonapi/…
    const lang = otherLang(options);
    this.read = lang ? `${this.base}/${lang}` : this.base;
  }

  private readonly read: string;

  private value(raw: unknown, included: Map<string, JsonApiResource>, rel?: JsonApiResource['relationships'], name?: string): string {
    if (raw === undefined && rel && name && rel[name]) {
      const data = rel[name].data;
      const first = Array.isArray(data) ? data[0] : data;
      const file = first ? included.get(`${first.type}:${first.id}`) : undefined;
      const uri = (file?.attributes.uri as { url?: string } | undefined)?.url;
      return uri ? (uri.startsWith('http') ? uri : `${this.base}${uri}`) : '';
    }
    if (raw === null || raw === undefined) return '';
    if (typeof raw === 'boolean') return flagValue(raw);
    if (typeof raw === 'object') {
      const o = raw as Record<string, unknown>;
      if ('uri' in o) return String(o.uri ?? '').replace(/^internal:/, this.base);
      if ('processed' in o) return String(o.processed ?? '');
      if ('value' in o) return String(o.value ?? '');
      return '';
    }
    return String(raw);
  }

  normalize(res: JsonApiResource, section: Section, includedList: JsonApiResource[] = []): Item {
    const included = new Map(includedList.map((r) => [`${r.type}:${r.id}`, r]));
    const a = res.attributes;
    const fields: Record<string, string> = {};
    for (const [key, def] of Object.entries(section.fields)) {
      const name = drupalField(section.type, key);
      if (def.type === 'post') {
        // A reference to another node, e.g. the form shown on a facility: keep its node id.
        const data = res.relationships?.[name]?.data;
        const ref = Array.isArray(data) ? data[0] : data;
        const nid = ref?.meta?.drupal_internal__target_id;
        if (nid) fields[key] = String(nid);
        continue;
      }
      const v = this.value(a[name], included, res.relationships, name);
      if (v !== '') fields[key] = v;
      if (def.type === 'image') {
        const data = res.relationships?.[name]?.data;
        const ref = Array.isArray(data) ? data[0] : data;
        if (ref?.meta?.alt) fields.alt = ref.meta.alt;
      }
    }
    const terms: string[] = [];
    for (const vid of section.vocabularies) {
      const data = res.relationships?.[drupalVocabField(vid)]?.data;
      for (const ref of Array.isArray(data) ? data : data ? [data] : []) {
        const term = included.get(`${ref.type}:${ref.id}`);
        if (term) terms.push(String(term.attributes.name ?? ''));
      }
    }
    const body = a.field_uni_body as { processed?: string; value?: string } | null | undefined;
    return {
      id: res.id,
      slug: String(a.drupal_internal__nid ?? res.id),
      section: section.path,
      title: String(a.title ?? ''),
      summary: plainText(String(a.field_uni_summary ?? '')),
      bodyHtml: body?.processed ?? body?.value ?? '',
      published: String(a.created ?? ''),
      fields,
      terms,
    };
  }

  private url(section: Section, query: Record<string, string>): string {
    const include = [
      ...section.vocabularies.map(drupalVocabField),
      ...Object.entries(section.fields).filter(([, f]) => f.type === 'attachment' || f.type === 'image').map(([k]) => drupalField(section.type, k)),
    ];
    const qs = new URLSearchParams({ 'filter[status]': '1', ...query });
    if (include.length) qs.set('include', include.join(','));
    return `${this.read}/jsonapi/node/${section.type}?${qs}`;
  }

  async list(section: Section, options: ListOptions = {}): Promise<Item[]> {
    const doc = await getJson<JsonApiDocument>(this.fetchFn, this.url(section, { 'page[limit]': '50', sort: '-created' }), this.revalidate);
    const items = (doc?.data ?? []).map((r) => this.normalize(r, section, doc?.included));
    return arrange(items, section, options, this.timeZone);
  }

  async get(section: Section, slug: string): Promise<Item | null> {
    if (!/^\d+$/.test(slug)) return null;
    const doc = await getJson<JsonApiDocument>(this.fetchFn, this.url(section, { 'filter[drupal_internal__nid]': slug }), this.revalidate);
    return doc?.data?.[0] ? this.normalize(doc.data[0], section, doc.included) : null;
  }

  async search(query: string): Promise<SearchHit[]> {
    const data = await getJson<DrupalSearch>(this.fetchFn, `${this.read}/api/uni/search?${new URLSearchParams({ q: query })}`, this.revalidate);
    return (data?.results ?? []).map((r) => {
      const section = sectionByType(r.type);
      return { title: r.title, summary: r.summary ?? '', section: section?.path, slug: section ? String(r.id) : undefined, url: r.url };
    });
  }

  async alerts(now = new Date()): Promise<Alert[]> {
    return activeAlerts(await this.list(ALERT_SECTION), now, this.timeZone);
  }

  async subscribe(email: string, lists: string[]): Promise<{ ok: boolean; errors: Record<string, string> }> {
    return postJson(this.fetchFn, `${this.base}/api/uni/subscribe?_format=json`, { email, lists, consent: '1' });
  }

  async form(id: string): Promise<FormDef | null> {
    if (!/^\d+$/.test(id)) return null;
    return toFormDef(await getJson(this.fetchFn, `${this.read}/api/uni/forms/${id}`, 60));
  }

  async submitForm(id: string, values: Record<string, string>, files: FormFiles = {}, context = ''): Promise<FormResult> {
    if (!/^\d+$/.test(id)) return { ok: false, errors: { form: 'not_found' } };
    return sendForm(this.fetchFn, `${this.base}/api/uni/forms/${id}`, values, files, /^\d+$/.test(context) ? context : '');
  }

  async page(slug: string): Promise<Item | null> {
    if (!/^[a-z0-9-]{1,100}$/.test(slug)) return null;
    const found = await getJson<{ nid?: number; type?: string }>(this.fetchFn, `${this.read}/api/uni/page?${new URLSearchParams({ path: `/${slug}` })}`, this.revalidate);
    return found?.nid && found.type === 'page' ? this.get(PAGE_SECTION, String(found.nid)) : null;
  }

  async requestStatus(ref: string): Promise<RequestStatus | null> {
    if (!isRef(ref)) return null;
    return toStatus(await getJson(this.fetchFn, `${this.base}/api/uni/requests/${encodeURIComponent(ref.trim().toUpperCase())}`, 0));
  }

  async availability(facility: Item): Promise<Busy[]> {
    const id = facility.slug;
    if (!/^\d+$/.test(id)) return [];
    return toBusy(await getJson(this.fetchFn, `${this.read}/api/uni/facilities/${id}/availability`, 300));
  }

  async quickLinks(): Promise<QuickLink[]> {
    return toQuickLinks(await getJson(this.fetchFn, `${this.read}/api/uni/quick-links`, this.revalidate));
  }

  async redirect(path: string): Promise<Redirect | null> {
    return toRedirect(await getJson(this.fetchFn, `${this.base}/api/uni/redirect?${new URLSearchParams({ path })}`, this.revalidate));
  }
}
