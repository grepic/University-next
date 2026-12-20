import Link from 'next/link';
import { localPath, t, type Lang } from '@/lib/i18n';
import { currentLang, localSource } from '@/lib/lang';
import type { Theme } from '@/lib/config';
import type { Item, Section } from '@/lib/types';
import { Block, Column, Hero, Split, Tasks } from './Blocks';
import { Stats } from './QuickLinks';
import { STAT_SECTION } from '@/lib/sections';
import { ProgramFinder } from './University';
import { AUDIENCES, audienceSlug } from '@/lib/university';

interface HomeProps {
  theme: Theme;
  name: string;
  tagline: string;
  sections: Section[];
}

type Loaded = Record<string, { section: Section; items: Item[] }>;

async function load(sections: Section[], wanted: Record<string, number>): Promise<Loaded> {
  const source = await localSource();
  const out: Loaded = {};
  await Promise.all(
    Object.entries(wanted).map(async ([path, limit]) => {
      const section = sections.find((s) => s.path === path);
      if (section) out[path] = { section, items: await source.list(section, { limit }) };
    }),
  );
  return out;
}

/** Figures for the "By the numbers" band, if the CMS has any. */
async function figures() {
  const source = await localSource();
  const items = await source.list(STAT_SECTION, { limit: 6 }).catch(() => []);
  return items.filter((i) => i.fields.value).map((i) => ({ value: i.fields.value, label: i.title, link: i.fields.link }));
}

/** Audience doors: "Future students", "Parents and families"… */
function Paths({ lang }: { lang: Lang }) {
  return (
    <section className="k-section k-section-alt" aria-labelledby="h-paths">
      <div className="k-wrap">
        <div className="k-head"><h2 id="h-paths">{t(lang, 'k.pathsTitle')}</h2></div>
        <ul className="k-paths">
          {AUDIENCES.slice(0, 4).map((a) => <li key={a}><Link href={localPath(lang, `/for/${audienceSlug(a)}`)}>{a}</Link></li>)}
        </ul>
      </div>
    </section>
  );
}

/** The university home page; each design orders and shapes the blocks differently. */
export async function Home({ theme, name, tagline, sections }: HomeProps) {
  const lang = await currentLang();
  const stats = await figures();
  const source = await localSource();
  const links = await source.quickLinks().catch(() => []);
  const d = await load(sections, { degrees: 60, news: 4, events: 3, 'academic-calendar': 4, centers: 3, media: 3, testimonials: 3, give: 1 });
  const degrees = d.degrees?.items ?? [];
  const featured = d.degrees ? { section: d.degrees.section, items: degrees.slice(0, 6) } : undefined;
  const popular = links.slice(0, 4);
  const short = name.replace(/\s+(University|College|Institute)$/i, '');
  const finder = degrees.length > 0 && (
    <section className="k-section k-section-alt" aria-labelledby="h-finder">
      <div className="k-wrap">
        <div className="k-head">
          <div><h2 id="h-finder">{t(lang, 'findProgram')}</h2><p>{t(lang, 'k.finderText')}</p></div>
          <Link className="k-more" href={localPath(lang, '/degrees')}>{t(lang, 'k.viewAll')}</Link>
        </div>
        <ProgramFinder lang={lang} degrees={degrees} />
      </div>
    </section>
  );
  const quotes = d.testimonials && <Block data={d.testimonials} variant="row" lang={lang} />;

  if (theme === 'business-hub') {
    return (
      <>
        <Hero layout="full" eyebrow={name} title={t(lang, 'k.researchTitle')} lead={tagline} lang={lang} popular={popular} />
        <Stats items={stats} lang={lang} />
        <Block data={d.centers} lang={lang} />
        <Block title={t(lang, 'k.latest')} data={d.news} variant="feature" alt lang={lang} />
        <Block title={t(lang, 'k.upcoming')} data={d.events} lang={lang} />
        <Block data={d.media} alt lang={lang} />
        <Block data={d.give} lang={lang} />
      </>
    );
  }
  if (theme === 'destination') {
    return (
      <>
        <Hero layout="full" eyebrow={name} title={t(lang, 'k.campusTitle', short)} lead={tagline} lang={lang} popular={popular} />
        <Tasks links={links} lang={lang} />
        <Block title={t(lang, 'k.upcoming')} data={d.events} lang={lang} />
        <Block data={d.media} variant="feature" alt lang={lang} />
        {quotes}
        {finder}
        <Split title={t(lang, 'k.visit')} text={t(lang, 'k.visitText')} href={localPath(lang, '/events')} label={t(lang, 'k.visit')} />
        <Block title={t(lang, 'k.latest')} data={d.news} alt lang={lang} />
      </>
    );
  }
  if (theme === 'civic-clear') {
    return (
      <>
        <Hero layout="full" eyebrow={name} title={t(lang, 'k.heroTitle')} lead={tagline} lang={lang} popular={popular} />
        <Tasks links={links} lang={lang} />
        {finder}
        <Stats items={stats} lang={lang} />
        <Block data={featured} lang={lang} />
        <section className="k-section k-section-alt">
          <div className="k-wrap k-columns">
            <Column data={d['academic-calendar']} lang={lang} />
            <Column data={d.events} lang={lang} />
          </div>
        </section>
        <Paths lang={lang} />
      </>
    );
  }
  // institutional: editorial university home.
  return (
    <>
      <Hero layout="split" eyebrow={name} title={tagline} lang={lang} popular={popular} />
      <Tasks links={links} lang={lang} />
      <Block title={t(lang, 'k.latest')} data={d.news} variant="feature" lang={lang} />
      <Stats items={stats} lang={lang} />
      {finder}
      <Block data={featured} lang={lang} />
      <Block title={t(lang, 'k.upcoming')} data={d.events} alt lang={lang} />
      <Block data={d.centers} lang={lang} />
      {quotes}
    </>
  );
}
