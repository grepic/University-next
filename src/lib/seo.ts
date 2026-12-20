import type { Metadata } from 'next';
import { siteConfig } from './config';
import { plainText } from './html';
import { languages, localPath, LOCALES, type Lang } from './i18n';
import { currentLang } from './lang';

export function siteUrl(): string {
  return (process.env.UNI_SITE_URL ?? '').replace(/\/+$/, '');
}

/** Absolute URL of a site path in a language. */
export function absUrl(lang: Lang, path: string): string {
  return `${siteUrl()}${localPath(lang, path)}`;
}

/** Title, description, canonical link, hreflang alternates and Open Graph for a page. */
/** Plain text cut at a word boundary, at most max characters. */
export function clip(text: string, max = 155): string {
  const t = text.replace(/\s+/g, ' ').trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max - 1);
  const space = cut.lastIndexOf(' ');
  return `${(space > max * 0.6 ? cut.slice(0, space) : cut).replace(/[ ,.;:–-]+$/, '')}…`;
}

/** Share image made from the title, in the design's header colours (see app/og/route.tsx). */
export function shareImage(title: string, label = ''): string {
  const qs = new URLSearchParams({ title: title.slice(0, 140), ...(label ? { label: label.slice(0, 40) } : {}) });
  return `${siteUrl()}/og?${qs}`;
}

export interface MetaOptions {
  /** Content type shown on the generated share image ("News", "Event"). */
  label?: string;
  /** Article pages get og:type article and their publication time. */
  article?: { published?: string; modified?: string };
  /** Alt text of the given image. */
  imageAlt?: string;
}

/** BreadcrumbList for schema.org: [name, absolute URL] pairs from home to the page. */
export function breadcrumbLd(items: Array<[string, string]>): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item })),
  };
}

export async function pageMeta(path: string, title: string | undefined, description?: string, image?: string, options: MetaOptions = {}): Promise<Metadata> {
  const lang = await currentLang();
  const langs = languages();
  const c = siteConfig();
  const alternates: Metadata['alternates'] = { canonical: absUrl(lang, path) };
  if (langs.length > 1) {
    alternates.languages = Object.fromEntries([...langs.map((l) => [l, absUrl(l, path)]), ['x-default', absUrl(langs[0], path)]]);
  }
  const desc = clip(description ?? c.tagline);
  const shareTitle = title ?? c.name;
  const img = image
    ? { url: image, ...(options.imageAlt ? { alt: options.imageAlt } : {}) }
    : { url: shareImage(shareTitle, options.label), width: 1200, height: 630, alt: shareTitle };
  const og = {
    siteName: c.name,
    title: shareTitle,
    description: desc,
    url: absUrl(lang, path),
    locale: LOCALES[lang].replace('-', '_'),
    images: [img],
  };
  return {
    ...(title ? { title } : {}),
    ...(description ? { description: clip(description) } : {}),
    alternates,
    openGraph: options.article
      ? { ...og, type: 'article', ...(options.article.published ? { publishedTime: options.article.published } : {}), ...(options.article.modified ? { modifiedTime: options.article.modified } : {}) }
      : { ...og, type: 'website' },
    twitter: { card: 'summary_large_image', title: shareTitle, description: desc, images: [img.url] },
    robots: { 'max-image-preview': 'large' },
  };
}

/** Description for an item: its summary, else the start of its text. */
export function itemDescription(summary: string, bodyHtml: string): string {
  return clip(summary || plainText(bodyHtml));
}
