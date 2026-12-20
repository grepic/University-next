import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { DetailExtras } from '@/components/DetailExtras';
import { ItemCard } from '@/components/ItemCard';
import { PAGE_SECTION } from '@/lib/sections';
import { absUrl } from '@/lib/seo';
import { siteConfig } from '@/lib/config';
import { t, type Lang } from '@/lib/i18n';
import { currentLang, i18n, localSource } from '@/lib/lang';
import { followRedirect } from '@/lib/moved';
import { pageMeta, siteUrl } from '@/lib/seo';
import { AudienceNav, ProgramFinder } from '@/components/University';
import { DisclosureHub, Experts } from '@/components/UniversityPages';
import { findPrograms } from '@/lib/university';

export const revalidate = 300;

type Props = { params: Promise<{ section: string }>; searchParams: Promise<{ topic?: string; past?: string; department?: string; q?: string; level?: string; format?: string; area?: string }> };

function find(path: string) {
  return siteConfig().sections.find((s) => s.path === path);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const section = find((await params).section);
  const lang = await currentLang();
  if (!section) {
    const page = await (await localSource()).page((await params).section).catch(() => null);
    return page ? pageMeta(`/${page.slug}`, page.title, page.summary) : {};
  }
  const meta = await pageMeta(`/${section.path}`, t(lang, `section.${section.path}`), t(lang, `intro.${section.path}`));
  meta.alternates = { ...meta.alternates, types: { 'application/rss+xml': `${siteUrl()}/${section.path}/feed.xml` } };
  return meta;
}

/**
 * Page text with the shared [uni_…] codes (written in the demo file or pasted from WordPress) replaced by components.
 * WordPress and Drupal replace them themselves, so their HTML no longer holds codes.
 */
async function PageBody({ html, lang }: { html: string; lang: Lang }) {
  const parts = html.split(/(?:<p>\s*)?\[(uni_[a-z_]+)\](?:\s*<\/p>)?/);
  if (parts.length === 1) {
    // Body HTML comes from the site's own CMS editors.
    return <div className="body-html" dangerouslySetInnerHTML={{ __html: html }} />;
  }
  const source = await localSource();
  const degreesSection = find('degrees');
  const degrees = degreesSection ? await source.list(degreesSection) : [];
  return (
    <>
      {parts.map((part, n) => {
        if (n % 2 === 0) return part.trim() ? <div key={n} className="body-html" dangerouslySetInnerHTML={{ __html: part }} /> : null;
        if (part === 'uni_program_finder') return <ProgramFinder key={n} lang={lang} degrees={degrees} />;
        if (part === 'uni_audience_nav') return <AudienceNav key={n} lang={lang} />;
        if (part === 'uni_disclosures') return <DisclosureHub key={n} lang={lang} />;
        if (part === 'uni_experts') return <Experts key={n} lang={lang} />;
        return null;
      })}
    </>
  );
}

/** A standalone page at /<slug> (About, Report a concern), with its form if it has one. */
async function StandalonePage({ slug }: { slug: string }) {
  const page = await (await localSource()).page(slug).catch(() => null);
  if (!page) return null;
  const { lang, lp } = await i18n();
  return (
    <div className="wrap">
      <header className="page-head">
        <nav className="breadcrumb" aria-label={t(lang, 'breadcrumb')}><Link href={lp('/')}>{t(lang, 'home')}</Link></nav>
        <h1>{page.title}</h1>
      </header>
      <div className="detail-single">
        <PageBody html={page.bodyHtml || `<p>${page.summary.replace(/</g, '&lt;')}</p>`} lang={lang} />
        <DetailExtras item={page} section={PAGE_SECTION} url={absUrl(lang, `/${page.slug}`)} lang={lang} />
      </div>
    </div>
  );
}

export default async function SectionPage({ params, searchParams }: Props) {
  const section = find((await params).section);
  if (!section) {
    const page = await StandalonePage({ slug: (await params).section });
    if (page) return page;
    await followRedirect(`/${(await params).section}`);
    notFound();
  }
  const { topic, past, department, q, level, format, area } = await searchParams;
  const { lang, lp } = await i18n();
  const showPast = past === '1' && !!section.upcoming;
  const source = await localSource();
  let items = await source.list(section, { upcoming: showPast ? false : undefined });
  const topics = [...new Set(items.flatMap((i) => i.terms))].sort();
  if (topic) items = items.filter((i) => i.terms.includes(topic));
  // Program finder on /degrees: ?q=&level=&format=&area=
  const allDegrees = section.path === 'degrees' ? items : [];
  const finderValues = { q: q ?? '', level: level ?? '', format: format ?? '', area: area ?? '' };
  if (section.path === 'degrees') items = findPrograms(items, finderValues);
  // Department calendars: /events?department=<id or slug>.
  let deptName = '';
  if (department && section.fields.department) {
    const deptSection = find('departments');
    const depts = deptSection ? await source.list(deptSection) : [];
    const dept = depts.find((d) => d.id === department || d.slug === department);
    deptName = dept?.title ?? '';
    items = items.filter((i) => i.fields.department && (i.fields.department === department || i.fields.department === dept?.id || i.fields.department === dept?.slug));
  }

  return (
    <div className="wrap">
      <header className="page-head">
        <nav className="breadcrumb" aria-label={t(lang, 'breadcrumb')}><Link href={lp('/')}>{t(lang, 'home')}</Link></nav>
        <h1>{deptName ? t(lang, 'eventsOf', deptName) : t(lang, `section.${section.path}`)}</h1>
        <p className="lead">{t(lang, `intro.${section.path}`)}</p>
        {section.path === 'degrees' && (
          <>
            <ProgramFinder lang={lang} degrees={allDegrees} values={finderValues} />
            <p className="program-count" role="status">{t(lang, 'programCount', items.length)}</p>
          </>
        )}
        {section.path !== 'degrees' && topics.length > 1 && (
          <nav aria-label={t(lang, 'filterTopic')}>
            <ul className="tags">
              <li><Link href={lp(`/${section.path}`)} aria-current={!topic ? 'page' : undefined}>{t(lang, 'all')}</Link></li>
              {topics.map((x) => (
                <li key={x}><Link href={lp(`/${section.path}?topic=${encodeURIComponent(x)}`)} aria-current={topic === x ? 'page' : undefined}>{x}</Link></li>
              ))}
            </ul>
          </nav>
        )}
      </header>
      {section.path === 'history' && items.length ? (
        <ol className="uni-timeline" style={{ paddingBottom: '3rem' }}>
          {items.map((i) => (
            <li key={i.id}>
              <p className="uni-timeline-date">{i.fields.date_label || i.fields.year}</p>
              <h2><Link href={lp(`/${section.path}/${encodeURIComponent(i.slug)}`)}>{i.title}</Link></h2>
              {i.summary && <p>{i.summary}</p>}
            </li>
          ))}
        </ol>
      ) : items.length ? (
        <div className="grid k-cards" style={{ paddingBottom: '3rem' }}>
          {items.map((i) => <ItemCard key={i.id} item={i} section={section} />)}
        </div>
      ) : (
        <p style={{ paddingBottom: '3rem' }}>{t(lang, 'nothingYet')}</p>
      )}
      <p><a href={`/${section.path}/feed.xml`}>{t(lang, 'rss')}</a></p>
      {section.upcoming && (
        <p style={{ paddingBottom: '3rem' }}>
          {showPast ? <Link href={lp(`/${section.path}`)}>{t(lang, 'showUpcoming')}</Link> : <Link href={lp(`/${section.path}?past=1`)}>{t(lang, 'showPast')}</Link>}
        </p>
      )}
    </div>
  );
}
