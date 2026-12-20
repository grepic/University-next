import type { Metadata } from 'next';
import Link from 'next/link';
import { siteConfig } from '@/lib/config';
import { t } from '@/lib/i18n';
import { i18n, currentLang, localSource } from '@/lib/lang';
import { pageMeta } from '@/lib/seo';

export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  const lang = await currentLang();
  return pageMeta('/map', t(lang, 'mapAll'), t(lang, 'mapIntro'));
}

/** Every place with a map pin (facilities, businesses, sites, places): an overview map and the same places as a list. */
export default async function MapPage() {
  const { lang, lp } = await i18n();
  const source = await localSource();
  const sections = siteConfig().sections.filter((s) => s.fields.lat && s.fields.lng);
  const groups = await Promise.all(sections.map(async (s) => ({ section: s, items: (await source.list(s, { upcoming: false })).filter((i) => Number.isFinite(Number(i.fields.lat)) && Number.isFinite(Number(i.fields.lng)) && i.fields.lat && i.fields.lng) })));
  const all = groups.flatMap((g) => g.items);
  const lats = all.map((i) => Number(i.fields.lat));
  const lngs = all.map((i) => Number(i.fields.lng));
  const pad = 0.01;
  const bbox = all.length ? [Math.min(...lngs) - pad, Math.min(...lats) - pad, Math.max(...lngs) + pad, Math.max(...lats) + pad].map((n) => n.toFixed(5)).join(',') : '';
  return (
    <div className="wrap" style={{ paddingBottom: '3rem' }}>
      <header className="page-head">
        <h1>{t(lang, 'mapAll')}</h1>
        <p className="lead">{t(lang, 'mapIntro')}</p>
      </header>
      {bbox && (
        <figure className="map">
          <iframe title={t(lang, 'mapAll')} src={`https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik`} loading="lazy" width="100%" height="420" style={{ border: 0 }} />
        </figure>
      )}
      {groups.filter((g) => g.items.length).map((g) => (
        <section key={g.section.path} aria-labelledby={`h-${g.section.path}`}>
          <h2 id={`h-${g.section.path}`}>{t(lang, `section.${g.section.path}`)}</h2>
          <ul className="place-list">
            {g.items.map((i) => (
              <li key={i.id}>
                <Link href={lp(`/${g.section.path}/${encodeURIComponent(i.slug)}`)}>{i.title}</Link>
                {i.fields.address && <> – {i.fields.address}</>}
                {' '}(<a href={`https://www.openstreetmap.org/?mlat=${i.fields.lat}&mlon=${i.fields.lng}#map=17/${i.fields.lat}/${i.fields.lng}`}>{t(lang, 'openMap')}</a>)
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
