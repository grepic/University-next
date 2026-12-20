import Link from 'next/link';
import { localPath, t, type Lang } from '@/lib/i18n';
import { currentLang, localSource } from '@/lib/lang';
import type { Theme } from '@/lib/config';
import type { Item, Section } from '@/lib/types';
import { ItemCard, ItemList } from './ItemCard';
import { QuickLinks, Stats } from './QuickLinks';
import { STAT_SECTION } from '@/lib/sections';
import { SearchForm } from './SearchForm';
import { AudienceNav, ProgramFinder } from './University';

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

function Block({ title, data, variant = 'grid', lang }: { title?: string; data?: { section: Section; items: Item[] }; variant?: 'grid' | 'list'; lang: Lang }) {
  if (!data || !data.items.length) return null;
  const { section, items } = data;
  return (
    <section className="block" aria-labelledby={`h-${section.path}`}>
      <div className="wrap">
        <div className="block-head">
          <h2 id={`h-${section.path}`}>{title ?? t(lang, `section.${section.path}`)}</h2>
          <Link href={localPath(lang, `/${section.path}`)}>{t(lang, 'allOf', t(lang, `section.${section.path}`).toLowerCase())}</Link>
        </div>
        {variant === 'grid'
          ? <div className="grid">{items.map((i) => <ItemCard key={i.id} item={i} section={section} />)}</div>
          : <ItemList items={items} section={section} />}
      </div>
    </section>
  );
}

function Column({ data, lang }: { data?: { section: Section; items: Item[] }; lang: Lang }) {
  if (!data || !data.items.length) return null;
  return (
    <div>
      <div className="block-head">
        <h2>{t(lang, `section.${data.section.path}`)}</h2>
        <Link href={localPath(lang, `/${data.section.path}`)}>{t(lang, 'all')}</Link>
      </div>
      <ItemList items={data.items} section={data.section} />
    </div>
  );
}

/** Figures for the "By the numbers" band, if the CMS has any. */
async function figures() {
  const source = await localSource();
  const items = await source.list(STAT_SECTION, { limit: 6 }).catch(() => []);
  return items.filter((i) => i.fields.value).map((i) => ({ value: i.fields.value, label: i.title, link: i.fields.link }));
}

/** The university home page; each design orders and shapes the blocks differently. */
export async function Home({ theme, name, tagline, sections }: HomeProps) {
  const lang = await currentLang();
  const stats = await figures();
  const source = await localSource();
  const links = await source.quickLinks().catch(() => []);
  const d = await load(sections, { degrees: 60, news: 4, events: 4, 'academic-calendar': 4, centers: 3, media: 3, testimonials: 3, give: 1 });
  const degrees = d.degrees?.items ?? [];
  const featured = d.degrees ? { section: d.degrees.section, items: degrees.slice(0, 6) } : undefined;
  const hero = (
    <section className="hero">
      <div className="wrap">
        <h1>{name}</h1>
        <p>{tagline}</p>
        <SearchForm id="q-hero" lang={lang} />
        <AudienceNav lang={lang} />
      </div>
    </section>
  );
  const finder = degrees.length > 0 && (
    <section className="block" aria-labelledby="h-finder">
      <div className="wrap">
        <h2 id="h-finder">{t(lang, 'findProgram')}</h2>
        <ProgramFinder lang={lang} degrees={degrees} />
      </div>
    </section>
  );
  const quick = links.length > 0 && (
    <section className="block">
      <div className="wrap"><QuickLinks links={links} lang={lang} /></div>
    </section>
  );
  const newsEvents = (
    <section className="block">
      <div className="wrap two-col">
        <Column data={d.news} lang={lang} />
        <Column data={d.events} lang={lang} />
      </div>
    </section>
  );
  if (theme === 'business-hub') {
    return (
      <>
        {hero}
        <Stats items={stats} lang={lang} />
        <Block data={d.centers} lang={lang} />
        {newsEvents}
        <Block data={d.media} lang={lang} />
        <Block data={d.give} lang={lang} />
      </>
    );
  }
  if (theme === 'destination') {
    return (
      <>
        {hero}
        {quick}
        <Block data={d.events} lang={lang} />
        <Block data={d.media} lang={lang} />
        <Block data={d.testimonials} lang={lang} />
        {finder}
        <Block data={d.news} variant="list" lang={lang} />
      </>
    );
  }
  if (theme === 'civic-clear') {
    return (
      <>
        {hero}
        {quick}
        {finder}
        <Stats items={stats} lang={lang} />
        <Block data={featured} lang={lang} />
        <section className="block">
          <div className="wrap two-col">
            <Column data={d['academic-calendar']} lang={lang} />
            <Column data={d.events} lang={lang} />
          </div>
        </section>
      </>
    );
  }
  // institutional: editorial university home.
  return (
    <>
      {hero}
      {quick}
      <Stats items={stats} lang={lang} />
      {finder}
      <Block data={featured} lang={lang} />
      {newsEvents}
      <Block data={d.centers} lang={lang} />
      <Block data={d.testimonials} lang={lang} />
    </>
  );
}
