import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  const base = process.env.UNI_SITE_URL ?? '';
  return { rules: [{ userAgent: '*', allow: '/', disallow: ['/preview/'] }], sitemap: base ? `${base}/sitemap.xml` : undefined };
}
