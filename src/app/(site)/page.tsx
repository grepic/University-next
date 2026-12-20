import { Home } from '@/components/Home';
import { Slides } from '@/components/Slides';
import { currentLang } from '@/lib/lang';
import type { Metadata } from 'next';
import { siteConfig } from '@/lib/config';
import { pageMeta } from '@/lib/seo';

export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  return pageMeta('/', undefined, siteConfig().tagline);
}

export default async function HomePage() {
  const config = siteConfig();
  const lang = await currentLang();
  return (
    <>
      <Home theme={config.theme} name={config.name} tagline={config.tagline} sections={config.sections} />
      <Slides lang={lang} />
    </>
  );
}
