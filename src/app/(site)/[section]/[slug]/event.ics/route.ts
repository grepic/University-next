import { siteConfig } from '@/lib/config';
import { ics } from '@/lib/ics';
import { createSource, TIME_ZONE } from '@/lib/source';
import { siteUrl } from '@/lib/seo';

/** "Add to calendar" for one event, meeting or program. */
export async function GET(_req: Request, { params }: { params: Promise<{ section: string; slug: string }> }) {
  const { section: path, slug } = await params;
  const c = siteConfig();
  const section = c.sections.find((s) => s.path === path && ['events', 'meetings', 'programs'].includes(s.path));
  const item = section ? await createSource(c).get(section, decodeURIComponent(slug)) : null;
  const body = item && item.fields.start
    ? ics({ uid: `${section!.type}-${item.id}@${new URL(siteUrl() || 'https://example.edu').hostname}`, title: item.title, start: item.fields.start, end: item.fields.end, location: item.fields.location, description: item.summary, url: `${siteUrl()}/${path}/${item.slug}` }, TIME_ZONE)
    : null;
  if (!body) return new Response('Not found', { status: 404 });
  return new Response(body, { headers: { 'Content-Type': 'text/calendar; charset=utf-8', 'Content-Disposition': `attachment; filename="${path}-${item!.slug.replace(/[^a-z0-9-]/gi, '')}.ics"` } });
}
