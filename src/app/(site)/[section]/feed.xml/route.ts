import { siteConfig } from '@/lib/config';
import { createSource } from '@/lib/source';
import { rss } from '@/lib/rss';
import { siteUrl } from '@/lib/seo';

export const revalidate = 300;

/** RSS for any section: /news/feed.xml, /events/feed.xml, /bids/feed.xml… */
export async function GET(_req: Request, { params }: { params: Promise<{ section: string }> }) {
  const { section: path } = await params;
  const c = siteConfig();
  const section = c.sections.find((s) => s.path === path);
  if (!section) return new Response('Not found', { status: 404 });
  const items = await createSource(c).list(section, { limit: 30 });
  const base = siteUrl();
  const xml = rss({
    title: `${c.name}: ${section.label}`,
    link: `${base}/${section.path}`,
    description: section.intro,
    items: items.map((i) => ({ title: i.title, link: `${base}/${section.path}/${encodeURIComponent(i.slug)}`, description: i.summary, published: i.published, guid: `${section.type}:${i.id}` })),
  });
  return new Response(xml, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
}
