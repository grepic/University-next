import Link from 'next/link';
import { ICONS } from '@/lib/icons';
import { localPath, t, type Lang } from '@/lib/i18n';
import type { QuickLink } from '@/lib/types';

/** "I want to…" tiles with simple line icons: icon-led navigation in place of long text menus. */
export function QuickLinks({ links, lang }: { links: QuickLink[]; lang: Lang }) {
  if (!links.length) return null;
  return (
    <nav className="quick-links" aria-labelledby="h-quick">
      <h2 id="h-quick">{t(lang, 'iWantTo')}</h2>
      <ul>
        {links.map((l) => {
          const internal = l.url.startsWith('/');
          const body = (
            <>
              <svg className="icon" width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d={ICONS[l.icon] ?? ICONS.info} /></svg>
              <span>{l.label}</span>
            </>
          );
          return <li key={`${l.label}${l.url}`}>{internal ? <Link href={localPath(lang, l.url)}>{body}</Link> : <a href={l.url} rel="noopener">{body}</a>}</li>;
        })}
      </ul>
    </nav>
  );
}

/** "By the numbers" band. */
export function Stats({ items, lang }: { items: Array<{ value: string; label: string; link?: string }>; lang: Lang }) {
  if (!items.length) return null;
  return (
    <section className="k-stats stats-band" aria-label={t(lang, 'byNumbers')}>
      <div className="k-wrap">
        <ul>
          {items.map((s) => (
            <li key={s.label}>
              {s.link ? <a href={s.link}><strong>{s.value}</strong> <span>{s.label}</span></a> : <><strong>{s.value}</strong> <span>{s.label}</span></>}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
