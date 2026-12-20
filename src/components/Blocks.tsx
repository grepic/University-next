import Link from 'next/link';
import { ICONS } from '@/lib/icons';
import { localPath, t, type Lang } from '@/lib/i18n';
import type { Item, QuickLink, Section } from '@/lib/types';
import { ItemCard, ItemList } from './ItemCard';
import { SearchForm } from './SearchForm';

/** Building blocks of the home pages, shared by every design (classes k-*, see skin.css). */
export type Data = { section: Section; items: Item[] };

/** A titled band of cards with a "View all" link. */
export function Block({ title, intro, data, variant, alt = false, lang }: { title?: string; intro?: string; data?: Data; variant?: 'feature' | 'row'; alt?: boolean; lang: Lang }) {
  if (!data || !data.items.length) return null;
  const { section, items } = data;
  return (
    <section className={`k-section${alt ? ' k-section-alt' : ''}`} aria-labelledby={`h-${section.path}`}>
      <div className="k-wrap">
        <div className="k-head">
          <div>
            <h2 id={`h-${section.path}`}>{title ?? t(lang, `section.${section.path}`)}</h2>
            {intro && <p>{intro}</p>}
          </div>
          <Link className="k-more" href={localPath(lang, `/${section.path}`)}>{t(lang, 'allOf', t(lang, `section.${section.path}`).toLowerCase())}</Link>
        </div>
        <div className="k-cards" data-variant={variant}>{items.map((i) => <ItemCard key={i.id} item={i} section={section} />)}</div>
      </div>
    </section>
  );
}

export function Column({ data, lang }: { data?: Data; lang: Lang }) {
  if (!data || !data.items.length) return null;
  return (
    <div>
      <div className="k-head">
        <h2>{t(lang, `section.${data.section.path}`)}</h2>
        <Link className="k-more" href={localPath(lang, `/${data.section.path}`)}>{t(lang, 'k.viewAll')}</Link>
      </div>
      <ItemList items={data.items} section={data.section} />
    </div>
  );
}

/** Big hero: picture (the design's artwork), headline, search and popular tasks. */
export function Hero({ layout, eyebrow, title, lead, lang, search = true, popular = [], children }: {
  layout: 'split' | 'full'; eyebrow?: string; title: React.ReactNode; lead?: string; lang: Lang; search?: boolean | string;
  popular?: Array<{ label: string; url: string }>; children?: React.ReactNode;
}) {
  return (
    <section className="k-hero hero" data-layout={layout}>
      <div className="k-hero-art" aria-hidden="true" />
      <div className="k-wrap k-hero-inner">
        <div className="k-hero-text">
          {eyebrow && <p className="k-eyebrow">{eyebrow}</p>}
          <h1>{title}</h1>
          {lead && <p className="k-lead">{lead}</p>}
          {search && <SearchForm id="q-hero" label={typeof search === 'string' ? search : undefined} lang={lang} />}
          {popular.length > 0 && (
            <ul className="k-chips">
              <li>{t(lang, 'k.popular')}</li>
              {popular.map((l) => <li key={l.url}>{l.url.startsWith('/') ? <Link href={localPath(lang, l.url)}>{l.label}</Link> : <a href={l.url} rel="noopener">{l.label}</a>}</li>)}
            </ul>
          )}
          {children}
        </div>
      </div>
    </section>
  );
}

/** "I want to…" tiles in a panel that overlaps the hero. */
export function Tasks({ links, services, lang }: { links: QuickLink[]; services?: Data; lang: Lang }) {
  const tiles = links.length
    ? links.map((l) => ({ label: l.label, url: l.url, icon: l.icon }))
    : (services?.items ?? []).map((s) => ({ label: s.title, url: `/services/${s.slug}`, icon: 'info' }));
  if (!tiles.length) return null;
  return (
    <section className="k-tasks" aria-labelledby="h-tasks">
      <div className="k-wrap">
        <nav className="k-tasks-panel" aria-labelledby="h-tasks">
          <h2 id="h-tasks">{t(lang, 'iWantTo')}</h2>
          <ul>
            {tiles.slice(0, 8).map((l) => {
              const body = (
                <>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d={ICONS[l.icon] ?? ICONS.info} /></svg>
                  <span>{l.label}</span>
                </>
              );
              return <li key={l.url + l.label}>{l.url.startsWith('/') ? <Link href={localPath(lang, l.url)}>{body}</Link> : <a href={l.url} rel="noopener">{body}</a>}</li>;
            })}
          </ul>
        </nav>
      </div>
    </section>
  );
}

/** A picture and a short text with a button. */
export function Split({ title, text, href, label }: { title: string; text: string; href: string; label: string }) {
  return (
    <section className="k-section">
      <div className="k-wrap k-split">
        <div className="k-split-art" aria-hidden="true" />
        <div>
          <h2>{title}</h2>
          <p className="k-lead">{text}</p>
          <Link className="k-btn" href={href}>{label}</Link>
        </div>
      </div>
    </section>
  );
}

