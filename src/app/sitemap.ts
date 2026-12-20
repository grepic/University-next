import type { MetadataRoute } from 'next';
import { siteConfig } from '@/lib/config';
import { languages } from '@/lib/i18n';
import { absUrl } from '@/lib/seo';
import { createSource } from '@/lib/source';

export const revalidate = 3600;

/** Every public page in every language, each with its hreflang alternates. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const config = siteConfig();
  const langs = languages();
  const source = createSource(config);
  const paths = ['/', '/search', '/accessibility'];
  for (const section of config.sections) {
    paths.push(`/${section.path}`);
    for (const item of await source.list(section, { upcoming: false })) paths.push(`/${section.path}/${item.slug}`);
  }
  return paths.flatMap((p) => langs.map((l) => ({
    url: absUrl(l, p),
    ...(langs.length > 1 ? { alternates: { languages: Object.fromEntries(langs.map((x) => [x, absUrl(x, p)])) } } : {}),
  })));
}
