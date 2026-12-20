import { ImageResponse } from 'next/og';
import { siteConfig } from '@/lib/config';
import { SHARE_COLORS } from '@/lib/shareColors';

export const runtime = 'nodejs';

/** 1200×630 share image with the site name, the page title and its content type. */
export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const title = (url.searchParams.get('title') ?? '').slice(0, 140);
  const label = (url.searchParams.get('label') ?? '').slice(0, 40);
  const c = siteConfig();
  const [bg, fg] = SHARE_COLORS[c.theme] ?? ['#1e3a8a', '#ffffff'];
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', background: bg, color: fg, padding: '80px', fontSize: 30 }}>
        <div style={{ width: 120, height: 8, background: fg, marginBottom: 28 }} />
        <div style={{ opacity: 0.8 }}>{c.name}</div>
        <div style={{ fontSize: title.length > 60 ? 52 : 64, fontWeight: 700, lineHeight: 1.15, marginTop: 36, display: 'flex' }}>{title || c.tagline}</div>
        <div style={{ marginTop: 'auto', opacity: 0.8 }}>{label}</div>
      </div>
    ),
    { width: 1200, height: 630, headers: { 'Cache-Control': 'public, max-age=86400, stale-while-revalidate=604800' } },
  );
}
