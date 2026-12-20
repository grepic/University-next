import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ItemCard } from '@/components/ItemCard';
import { AudienceNav } from '@/components/University';
import { siteConfig } from '@/lib/config';
import { t } from '@/lib/i18n';
import { i18n, localSource } from '@/lib/lang';
import { pageMeta } from '@/lib/seo';
import { audienceBySlug } from '@/lib/university';

export const revalidate = 300;

type Props = { params: Promise<{ audience: string }> };

const SHOWN = ['services', 'degrees', 'events', 'news', 'faq', 'documents'];

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const name = audienceBySlug((await params).audience);
  return name ? pageMeta(`/for/${(await params).audience}`, name, '') : {};
}

/** Everything tagged for one audience: services, programs, events, news, FAQ and documents. */
export default async function AudiencePage({ params }: Props) {
  const name = audienceBySlug((await params).audience);
  if (!name) notFound();
  const { lang, lp } = await i18n();
  const source = await localSource();
  const sections = siteConfig().sections.filter((s) => SHOWN.includes(s.path));
  const groups = await Promise.all(sections.map(async (section) => ({ section, items: (await source.list(section).catch(() => [])).filter((i) => i.terms.includes(name)).slice(0, 12) })));
  const found = groups.filter((g) => g.items.length);
  return (
    <div className="wrap">
      <header className="page-head">
        <nav className="breadcrumb" aria-label={t(lang, 'breadcrumb')}><Link href={lp('/')}>{t(lang, 'home')}</Link></nav>
        <h1>{t(lang, 'forAudience', name)}</h1>
        <AudienceNav lang={lang} />
      </header>
      {found.length ? found.map(({ section, items }) => (
        <section key={section.path} className="block" aria-labelledby={`h-${section.path}`}>
          <h2 id={`h-${section.path}`}>{t(lang, `section.${section.path}`)}</h2>
          <div className="grid">{items.map((i) => <ItemCard key={i.id} item={i} section={section} />)}</div>
        </section>
      )) : <p style={{ paddingBottom: '3rem' }}>{t(lang, 'nothingYet')}</p>}
    </div>
  );
}
