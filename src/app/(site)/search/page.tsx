import type { Metadata } from 'next';
import Link from 'next/link';
import { SearchForm } from '@/components/SearchForm';
import { t } from '@/lib/i18n';
import { currentLang, i18n, localSource } from '@/lib/lang';
import { pageMeta } from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  return pageMeta('/search', t(await currentLang(), 'search'));
}

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const q = ((await searchParams).q ?? '').trim().slice(0, 200);
  const { lang, lp } = await i18n();
  const hits = q ? await (await localSource()).search(q) : [];
  return (
    <div className="wrap" style={{ paddingBottom: '3rem' }}>
      <header className="page-head">
        <h1>{t(lang, 'search')}</h1>
        <SearchForm id="q-page" defaultValue={q} lang={lang} />
      </header>
      {q && (
        <>
          <p role="status">{hits.length === 1 ? t(lang, 'result') : t(lang, 'results', hits.length)} “{q}”</p>
          <ul className="list">
            {hits.map((h, i) => (
              <li key={i}>
                <h3>{h.section && h.slug ? <Link href={lp(`/${h.section}/${h.slug}`)}>{h.title}</Link> : <a href={h.url}>{h.title}</a>}</h3>
                {h.summary && <p>{h.summary}</p>}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
