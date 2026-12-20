import Link from 'next/link';
import { LANG_NAMES, languages, localPath, t } from '@/lib/i18n';
import { currentLang, currentPath, localSource } from '@/lib/lang';
import type { Section } from '@/lib/types';
import { AUDIENCES, audienceSlug } from '@/lib/university';

const PRIMARY: Record<string, string[]> = {
  'civic-clear': ['degrees', 'services', 'academic-calendar', 'news', 'events'],
  destination: ['degrees', 'events', 'media', 'news'],
  institutional: ['degrees', 'news', 'events', 'directory', 'centers'],
  'business-hub': ['centers', 'news', 'events', 'directory', 'give'],
};

/** "City of Riverton" -> ["City of", "Riverton"]. */
export function splitName(name: string): [string, string] {
  const m = name.match(/^(.+?)\s+(University|College|Institute)$/i);
  return m ? [m[2], m[1]] : ['', name];
}

export function Brand({ name, href }: { name: string; href: string }) {
  const [kind, place] = splitName(name);
  return (
    <Link className="k-brand brand" href={href}>
      <span className="k-emblem" aria-hidden="true">{place.charAt(0)}</span>
      <span>{kind && <small>{kind}</small>}<strong>{place}</strong></span>
    </Link>
  );
}

/** Utility bar, then the main header: brand, main menu, search and the most used task. */
export async function SiteHeader({ name, theme, sections, base = '' }: { name: string; theme: string; sections: Section[]; base?: string }) {
  const lang = await currentLang();
  const path = await currentPath();
  const langs = languages();
  const lp = (p: string) => localPath(lang, p, langs);
  const wanted = PRIMARY[theme] ?? PRIMARY['civic-clear'];
  const nav = wanted.map((p) => sections.find((s) => s.path === p)).filter((s): s is Section => !!s);
  const links = await (await localSource()).quickLinks().catch(() => []);
  const cta = links[0];
  return (
    <>
      <div className="k-util">
        <div className="k-wrap">
          <nav aria-label={t(lang, 'informationFor')}>
            <ul>{AUDIENCES.slice(0, 5).map((a) => <li key={a}><Link href={lp(`/for/${audienceSlug(a)}`)}>{a}</Link></li>)}</ul>
          </nav>
          <ul>
            <li><Link href={lp('/accessibility')}>{t(lang, 'accessibility')}</Link></li>
            {langs.length > 1 && langs.map((l) => (
              <li key={l}>
                {l === lang
                  ? <span aria-current="true" lang={l}>{LANG_NAMES[l]}</span>
                  : <a href={localPath(l, path, langs)} hrefLang={l} lang={l}>{LANG_NAMES[l]}</a>}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <header className="k-header site-header">
        <div className="k-wrap">
          <Brand name={name} href={base || lp('/')} />
          <nav className="k-nav" aria-label={t(lang, 'mainNav')}>
            <ul>
              {nav.map((s) => (
                <li key={s.path}><Link href={lp(`/${s.path}`)} aria-current={path.startsWith(`/${s.path}`) ? 'page' : undefined}>{t(lang, `section.${s.path}`)}</Link></li>
              ))}
            </ul>
          </nav>
          <Link className="k-icon-btn" href={lp('/search')} aria-label={t(lang, 'search')}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true" focusable="false"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
          </Link>
          {cta && (cta.url.startsWith('/')
            ? <Link className="k-btn" href={lp(cta.url)}>{cta.label}</Link>
            : <a className="k-btn" href={cta.url} rel="noopener">{cta.label}</a>)}
        </div>
      </header>
    </>
  );
}
