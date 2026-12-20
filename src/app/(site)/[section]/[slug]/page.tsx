import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { DetailExtras } from '@/components/DetailExtras';
import { FieldList } from '@/components/FieldList';
import { itemDate } from '@/components/ItemCard';
import { JsonLd, jsonLd } from '@/components/JsonLd';
import { siteConfig } from '@/lib/config';
import { t } from '@/lib/i18n';
import { i18n, localSource } from '@/lib/lang';
import { followRedirect } from '@/lib/moved';
import { absUrl, breadcrumbLd, itemDescription, pageMeta } from '@/lib/seo';

export const revalidate = 300;

type Props = { params: Promise<{ section: string; slug: string }> };

async function load(params: Props['params']) {
  const { section: path, slug } = await params;
  const section = siteConfig().sections.find((s) => s.path === path);
  if (!section) return null;
  const item = await (await localSource()).get(section, decodeURIComponent(slug));
  // Testimonials without the person's consent are never shown, not even by direct link.
  if (!item || (section.path === 'testimonials' && item.fields.consent !== '1')) return null;
  return { section, item };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const found = await load(params);
  if (!found) return {};
  const { section, item } = found;
  const lang = (await i18n()).lang;
  return pageMeta(`/${section.path}/${item.slug}`, item.title, itemDescription(item.summary, item.bodyHtml), item.fields.image || undefined, {
    label: t(lang, `section.${section.path}`),
    imageAlt: item.fields.image_alt || item.fields.alt || undefined,
    ...(section.schema === 'NewsArticle' ? { article: { published: item.published } } : {}),
  });
}

export default async function DetailPage({ params }: Props) {
  const found = await load(params);
  if (!found) {
    const { section, slug } = await params;
    await followRedirect(`/${section}/${slug}`);
    notFound();
  }
  const { section, item } = found;
  const { lang, lp } = await i18n();
  const date = itemDate(item, section, lang);
  const url = absUrl(lang, `/${section.path}/${item.slug}`);
  return (
    <div className="wrap">
      <JsonLd data={jsonLd(item, section, url)} />
      <JsonLd data={breadcrumbLd([[t(lang, 'home'), absUrl(lang, '/')], [t(lang, `section.${section.path}`), absUrl(lang, `/${section.path}`)], [item.title, url]])} />
      <header className="page-head">
        <nav className="breadcrumb" aria-label={t(lang, 'breadcrumb')}>
          <Link href={lp('/')}>{t(lang, 'home')}</Link> / <Link href={lp(`/${section.path}`)}>{t(lang, `section.${section.path}`)}</Link>
        </nav>
        <h1>{item.title}</h1>
        {item.fields.subtitle && <p className="lead">{item.fields.subtitle}</p>}
        {date && <p className="meta">{date}</p>}
      </header>
      <div className="detail">
        <div>
          {/* Body HTML comes from the site's own CMS editors. */}
          <div className="body-html" dangerouslySetInnerHTML={{ __html: item.bodyHtml || `<p>${item.summary.replace(/</g, '&lt;')}</p>` }} />
          {item.terms.length > 0 && <ul className="tags" aria-label={t(lang, 'topics')}>{item.terms.map((t) => <li key={t}>{t}</li>)}</ul>}
          <DetailExtras item={item} section={section} url={url} lang={lang} />
        </div>
        <FieldList item={item} section={section} />
      </div>
    </div>
  );
}
