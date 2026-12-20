import type { Metadata } from 'next';
import { siteConfig } from './config';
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
export async function pageMeta(path: string, title: string | undefined, description?: string, image?: string): Promise<Metadata> {
  const lang = await currentLang();
  const langs = languages();
  const c = siteConfig();
  const alternates: Metadata['alternates'] = { canonical: absUrl(lang, path) };
  if (langs.length > 1) {
    alternates.languages = Object.fromEntries([...langs.map((l) => [l, absUrl(l, path)]), ['x-default', absUrl(langs[0], path)]]);
  }
  return {
    ...(title ? { title } : {}),
    ...(description ? { description: description.slice(0, 160) } : {}),
    alternates,
    openGraph: {
      type: 'website',
      siteName: c.name,
      title: title ?? c.name,
      description: (description ?? c.tagline).slice(0, 160),
      url: absUrl(lang, path),
      locale: LOCALES[lang].replace('-', '_'),
      ...(image ? { images: [image] } : {}),
    },
  };
}
