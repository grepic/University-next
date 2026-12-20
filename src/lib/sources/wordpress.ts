import { plainText, lastSegment } from '../html';
import { ALERT_SECTION, PAGE_SECTION, sectionByType } from '../sections';
import type { Alert, Busy, FormDef, FormFiles, FormResult, Item, ListOptions, QuickLink, Redirect, RequestStatus, SearchHit, Section, Source } from '../types';
import { activeAlerts, arrange, flagValue, getJson, otherLang, postJson, sendForm, isRef, toBusy, toFormDef, toQuickLinks, toRedirect, toStatus, type FetchFn, type SourceOptions } from './common';

interface WpPost {
  id: number;
  slug: string;
  date: string;
  title?: { rendered?: string };
  excerpt?: { rendered?: string };
  content?: { rendered?: string };
  meta?: Record<string, unknown>;
  _embedded?: { 'wp:term'?: Array<Array<{ name?: string; taxonomy?: string }>>; 'wp:featuredmedia'?: Array<{ source_url?: string; alt_text?: string }> };
}

interface WpSearch {
  results?: Array<{ id: number; title: string; url: string; type: string; excerpt?: string }>;
}

/** Reads the uni-wordpress REST API (core wp/v2 routes plus uni/v1/search). */
export class WordPressSource implements Source {
  readonly name = 'wordpress';
  private readonly base: string;
  private readonly fetchFn: FetchFn;
  private readonly revalidate: number;
  private readonly timeZone: string;

  constructor(options: SourceOptions) {
    this.base = options.baseUrl.replace(/\/+$/, '');
    this.fetchFn = options.fetch ?? fetch;
    this.revalidate = options.revalidate ?? 300;
    this.timeZone = options.timeZone ?? 'UTC';
    this.lang = otherLang(options);
  }

  /** Polylang and WPML both filter the REST API by ?lang=. */
  private readonly lang: string;

  normalize(post: WpPost, section: Section): Item {
    const fields: Record<string, string> = {};
    for (const [key, def] of Object.entries(section.fields)) {
      const v = post.meta?.[`uni_${key}`];
      if (def.type === 'image') {
        // Slides and other image fields use the post's featured image.
        const media = post._embedded?.['wp:featuredmedia']?.[0];
        if (media?.source_url) fields[key] = media.source_url;
        if (media?.alt_text && !post.meta?.uni_alt) fields.alt = media.alt_text;
      } else if (def.type === 'checkbox') {
        if (flagValue(v)) fields[key] = '1';
      } else if (v !== undefined && v !== null && v !== '') {
        fields[key] = String(v);
      }
    }
    const terms = (post._embedded?.['wp:term'] ?? [])
      .flat()
      .filter((t) => t.taxonomy && section.vocabularies.includes(t.taxonomy))
      .map((t) => plainText(t.name));
    return {
      id: String(post.id),
      slug: post.slug,
      section: section.path,
      title: plainText(post.title?.rendered),
      summary: plainText(post.excerpt?.rendered),
      bodyHtml: post.content?.rendered ?? '',
      published: post.date,
      fields,
      terms,
    };
  }

  private url(type: string, query: Record<string, string>, media = false): string {
    const qs = new URLSearchParams({ _embed: media ? 'wp:term,wp:featuredmedia' : 'wp:term', ...query });
    if (this.lang) qs.set('lang', this.lang);
    return `${this.base}/wp-json/wp/v2/${type === 'page' ? 'pages' : type}?${qs}`;
  }

  private hasImage(section: Section): boolean {
    return Object.values(section.fields).some((f) => f.type === 'image');
  }

  async list(section: Section, options: ListOptions = {}): Promise<Item[]> {
    const posts = await getJson<WpPost[]>(this.fetchFn, this.url(section.type, { per_page: '100' }, this.hasImage(section)), this.revalidate);
    return arrange((posts ?? []).map((p) => this.normalize(p, section)), section, options, this.timeZone);
  }

  async get(section: Section, slug: string): Promise<Item | null> {
    const posts = await getJson<WpPost[]>(this.fetchFn, this.url(section.type, { slug }, this.hasImage(section)), this.revalidate);
    return posts?.[0] ? this.normalize(posts[0], section) : null;
  }

  async search(query: string): Promise<SearchHit[]> {
    const data = await getJson<WpSearch>(
      this.fetchFn,
      `${this.base}/wp-json/uni/v1/search?${new URLSearchParams({ q: query, ...(this.lang ? { lang: this.lang } : {}) })}`,
      this.revalidate,
    );
    return (data?.results ?? []).map((r) => {
      const section = sectionByType(r.type);
      return {
        title: plainText(r.title),
        summary: r.excerpt ?? '',
        section: section?.path,
        slug: section ? lastSegment(r.url) : undefined,
        url: r.url,
      };
    });
  }

  async alerts(now = new Date()): Promise<Alert[]> {
    return activeAlerts(await this.list(ALERT_SECTION), now, this.timeZone);
  }

  async subscribe(email: string, lists: string[]): Promise<{ ok: boolean; errors: Record<string, string> }> {
    return postJson(this.fetchFn, `${this.base}/wp-json/uni/v1/subscribe`, { email, lists, consent: '1' });
  }

  async form(id: string): Promise<FormDef | null> {
    if (!/^\d+$/.test(id)) return null;
    return toFormDef(await getJson(this.fetchFn, `${this.base}/wp-json/uni/v1/forms/${id}`, 60));
  }

  async submitForm(id: string, values: Record<string, string>, files: FormFiles = {}, context = ''): Promise<FormResult> {
    if (!/^\d+$/.test(id)) return { ok: false, errors: { form: 'not_found' } };
    return sendForm(this.fetchFn, `${this.base}/wp-json/uni/v1/forms/${id}`, values, files, /^\d+$/.test(context) ? context : '');
  }

  async page(slug: string): Promise<Item | null> {
    if (!/^[a-z0-9-]{1,100}$/.test(slug)) return null;
    return this.get(PAGE_SECTION, slug);
  }

  async requestStatus(ref: string): Promise<RequestStatus | null> {
    if (!isRef(ref)) return null;
    return toStatus(await getJson(this.fetchFn, `${this.base}/wp-json/uni/v1/requests/${encodeURIComponent(ref.trim().toUpperCase())}`, 0));
  }

  async availability(facility: Item): Promise<Busy[]> {
    const id = facility.id;
    if (!/^\d+$/.test(id)) return [];
    return toBusy(await getJson(this.fetchFn, `${this.base}/wp-json/uni/v1/facilities/${id}/availability`, 300));
  }

  async quickLinks(): Promise<QuickLink[]> {
    return toQuickLinks(await getJson(this.fetchFn, `${this.base}/wp-json/uni/v1/quick-links`, this.revalidate));
  }

  async redirect(path: string): Promise<Redirect | null> {
    return toRedirect(await getJson(this.fetchFn, `${this.base}/wp-json/uni/v1/redirect?${new URLSearchParams({ path })}`, this.revalidate));
  }
}
