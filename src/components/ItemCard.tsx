import Link from 'next/link';
import { formatDate } from '@/lib/dates';
import { LOCALES, t, type Lang } from '@/lib/i18n';
import { i18n } from '@/lib/lang';
import { TIME_ZONE } from '@/lib/source';
import type { Item, Section } from '@/lib/types';

export function itemDate(item: Item, section: Section, lang: Lang = 'en'): string {
  if (!section.dateField) return '';
  const raw = section.dateField === 'published' ? item.published : item.fields[section.dateField];
  return formatDate(raw, TIME_ZONE, LOCALES[lang]);
}

function lines(text?: string): string[] {
  return (text ?? '').split('\n').map((l) => l.trim()).filter(Boolean);
}

/** A testimonial: the quote with the person's name, role and organization. */
function Quote({ item }: { item: Item }) {
  const f = item.fields;
  return (
    <figure className="k-card card quote"><div className="k-card-body">
      <blockquote><p>{item.title}</p>{item.summary && <p>{item.summary}</p>}</blockquote>
      <figcaption><strong>{f.person}</strong>{[f.role, f.organization].filter(Boolean).length > 0 && <>, {[f.role, f.organization].filter(Boolean).join(', ')}</>}</figcaption>
    </div></figure>
  );
}

/** A price plan: price, what is included and the button. */
function Plan({ item, lang }: { item: Item; lang: Lang }) {
  const f = item.fields;
  const href = f.cta_url && /^(https?:|mailto:|\/)/i.test(f.cta_url) ? f.cta_url : '';
  return (
    <article className={`k-card k-card-body card plan${f.recommended === '1' ? ' plan-recommended' : ''}`}>
      {f.recommended === '1' && <p className="meta">{t(lang, 'recommended')}</p>}
      <h3>{item.title}</h3>
      <p className="plan-price"><strong>{f.price}</strong>{f.period && <span> / {f.period}</span>}</p>
      {item.summary && <p>{item.summary}</p>}
      {lines(f.includes).length > 0 && <ul className="plan-includes">{lines(f.includes).map((l) => <li key={l}>{l}</li>)}</ul>}
      {href && <p><a className="button" href={href}>{f.cta_label || t(lang, 'getInTouch')}</a></p>}
    </article>
  );
}

/** Month and day for the date stamp on event cards, in the site's time zone. */
export function stamp(raw: string | undefined, lang: Lang): { month: string; day: string } | null {
  if (!raw) return null;
  const d = new Date(/T|Z|[+-]\d\d:\d\d$/.test(raw) ? raw : `${raw}T12:00:00`);
  if (Number.isNaN(d.getTime())) return null;
  const f = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(LOCALES[lang], { timeZone: TIME_ZONE, ...o }).format(d);
  return { month: f({ month: 'short' }).replace('.', ''), day: f({ day: 'numeric' }) };
}

/** A picture for the card: the item's own photo when it has one, else the design's artwork (CSS). */
function photo(item: Item): string {
  const v = item.fields.image || item.fields.photo || item.fields.logo || '';
  return /^(https?:\/\/|\/)/.test(v) ? v : '';
}

export async function ItemCard({ item, section, compact = false }: { item: Item; section: Section; compact?: boolean }) {
  const { lang, lp } = await i18n();
  if (section.path === 'testimonials') return <Quote item={item} />;
  if (section.path === 'pricing') return <Plan item={item} lang={lang} />;
  const date = itemDate(item, section, lang);
  const raw = section.dateField && section.dateField !== 'published' ? item.fields[section.dateField] : '';
  const st = section.upcoming ? stamp(raw, lang) : null;
  const place = item.fields.location || item.fields.address?.split('\n')[0] || item.fields.client;
  const src = photo(item);
  return (
    <article className={`k-card card${st ? ' k-event' : ''}`}>
      <div className="k-media">
        {/* eslint-disable-next-line @next/next/no-img-element -- CMS images come from any host */}
        {src && <img src={src} alt="" loading="lazy" />}
        {st && <p className="k-date" aria-hidden="true"><span className="k-month">{st.month}</span><span className="k-day">{st.day}</span></p>}
      </div>
      <div className="k-card-body">
        {item.terms[0] && <p className="k-tag">{item.terms[0]}</p>}
        <h3><Link href={lp(`/${section.path}/${item.slug}`)}>{item.title}</Link></h3>
        {!compact && item.summary && <p>{item.summary}</p>}
        {(date || place) && <p className="k-meta meta">{[date, place].filter(Boolean).join(' · ')}</p>}
        {!compact && item.terms.length > 1 && (
          <ul className="tags visually-hidden" aria-label={t(lang, 'topics')}>{item.terms.map((x) => <li key={x}>{x}</li>)}</ul>
        )}
      </div>
    </article>
  );
}

export async function ItemList({ items, section }: { items: Item[]; section: Section }) {
  const { lang, lp } = await i18n();
  return (
    <ul className="k-list list">
      {items.map((item) => {
        const date = itemDate(item, section, lang);
        return (
          <li key={item.id}>
            <Link href={lp(`/${section.path}/${item.slug}`)}>{item.title}</Link>
            {date && <span className="k-meta meta">{date}</span>}
          </li>
        );
      })}
    </ul>
  );
}
