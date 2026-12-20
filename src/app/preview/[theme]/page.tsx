import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Frame } from '@/components/Frame';
import { Home } from '@/components/Home';
import { THEMES, THEME_LABELS, isTheme, siteConfig } from '@/lib/config';

export const revalidate = 300;

export function generateStaticParams() {
  return THEMES.map((theme) => ({ theme }));
}

type Props = { params: Promise<{ theme: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { theme } = await params;
  return isTheme(theme) ? { title: `${THEME_LABELS[theme]} design`, robots: { index: false } } : {};
}

export default async function PreviewPage({ params }: Props) {
  const { theme } = await params;
  if (!isTheme(theme)) notFound();
  const config = siteConfig();
  const bar = (
    <div className="preview-bar"><div className="wrap">Design preview: {THEME_LABELS[theme]} · <Link href="/designs" target="_top">All designs</Link></div></div>
  );
  return (
    <Frame theme={theme} name={config.name} sections={config.sections} before={bar}>
      <Home theme={theme} name={config.name} tagline={config.tagline} sections={config.sections} />
    </Frame>
  );
}
