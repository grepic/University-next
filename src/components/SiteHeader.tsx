import Link from 'next/link';
import { LANG_NAMES, languages, localPath, t } from '@/lib/i18n';
import { currentLang, currentPath } from '@/lib/lang';
import type { Section } from '@/lib/types';

const PRIMARY: Record<string, string[]> = {
  'civic-clear': ['degrees', 'services', 'academic-calendar', 'news', 'events'],
  destination: ['degrees', 'events', 'media', 'news'],
  institutional: ['degrees', 'news', 'events', 'directory', 'centers'],
  'business-hub': ['centers', 'news', 'events', 'directory', 'give'],
};

export async function SiteHeader({ name, theme, sections, base = '' }: { name: string; theme: string; sections: Section[]; base?: string }) {
  const lang = await currentLang();
  const path = await currentPath();
  const langs = languages();
  const lp = (p: string) => localPath(lang, p, langs);
  const wanted = PRIMARY[theme] ?? PRIMARY['civic-clear'];
  const nav = wanted.map((p) => sections.find((s) => s.path === p)).filter((s): s is Section => !!s);
  return (
    <header className="site-header">
      <div className="wrap">
        <Link className="brand" href={base || lp('/')}>{name}</Link>
        <nav aria-label={t(lang, 'mainNav')}>
          <ul>
            {nav.map((s) => (
              <li key={s.path}><Link href={lp(`/${s.path}`)}>{t(lang, `section.${s.path}`)}</Link></li>
            ))}
          </ul>
        </nav>
        <form className="search-mini" role="search" action={lp('/search')}>
          <label className="visually-hidden" htmlFor="q-mini">{t(lang, 'search')}</label>
          <input id="q-mini" name="q" type="search" placeholder={t(lang, 'search')} />
        </form>
        {langs.length > 1 && (
          <nav className="lang-switch" aria-label={t(lang, 'language')}>
            <ul>
              {langs.map((l) => (
                <li key={l}>
                  {l === lang
                    ? <span aria-current="true" lang={l}>{LANG_NAMES[l]}</span>
                    : <a href={localPath(l, path, langs)} hrefLang={l} lang={l}>{LANG_NAMES[l]}</a>}
                </li>
              ))}
            </ul>
          </nav>
        )}
      </div>
    </header>
  );
}
