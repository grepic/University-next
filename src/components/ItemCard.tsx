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
    <figure className="card quote">
      <blockquote><p>{item.title}</p>{item.summary && <p>{item.summary}</p>}</blockquote>
      <figcaption><strong>{f.person}</strong>{[f.role, f.organization].filter(Boolean).length > 0 && <>, {[f.role, f.organization].filter(Boolean).join(', ')}</>}</figcaption>
    </figure>
  );
}

/** A price plan: price, what is included and the button. */
function Plan({ item, lang }: { item: Item; lang: Lang }) {
  const f = item.fields;
  const href = f.cta_url && /^(https?:|mailto:|\/)/i.test(f.cta_url) ? f.cta_url : '';
  return (
    <article className={`card plan${f.recommended === '1' ? ' plan-recommended' : ''}`}>
      {f.recommended === '1' && <p className="meta">{t(lang, 'recommended')}</p>}
      <h3>{item.title}</h3>
      <p className="plan-price"><strong>{f.price}</strong>{f.period && <span> / {f.period}</span>}</p>
      {item.summary && <p>{item.summary}</p>}
      {lines(f.includes).length > 0 && <ul className="plan-includes">{lines(f.includes).map((l) => <li key={l}>{l}</li>)}</ul>}
      {href && <p><a className="button" href={href}>{f.cta_label || t(lang, 'getInTouch')}</a></p>}
    </article>
  );
}

export async function ItemCard({ item, section, compact = false }: { item: Item; section: Section; compact?: boolean }) {
  const { lang, lp } = await i18n();
  if (section.path === 'testimonials') return <Quote item={item} />;
  if (section.path === 'pricing') return <Plan item={item} lang={lang} />;
  const date = itemDate(item, section, lang);
  const place = item.fields.location || item.fields.address?.split('\n')[0] || item.fields.client;
  return (
    <article className="card">
      {date && <p className="meta">{date}</p>}
      <h3><Link href={lp(`/${section.path}/${item.slug}`)}>{item.title}</Link></h3>
      {!compact && item.summary && <p>{item.summary}</p>}
      {place && <p className="meta">{place}</p>}
      {!compact && item.terms.length > 0 && (
        <ul className="tags" aria-label={t(lang, 'topics')}>{item.terms.map((t) => <li key={t}>{t}</li>)}</ul>
      )}
    </article>
  );
}

export async function ItemList({ items, section }: { items: Item[]; section: Section }) {
  const { lang, lp } = await i18n();
  return (
    <ul className="list">
      {items.map((item) => {
        const date = itemDate(item, section, lang);
        return (
          <li key={item.id}>
            {date && <span className="meta">{date} · </span>}
            <Link href={lp(`/${section.path}/${item.slug}`)}>{item.title}</Link>
          </li>
        );
      })}
    </ul>
  );
}
