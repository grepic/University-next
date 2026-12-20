import type { Metadata } from 'next';
import { siteConfig } from '@/lib/config';
import { t } from '@/lib/i18n';
import { currentLang } from '@/lib/lang';
import { pageMeta } from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  return pageMeta('/accessibility', t(await currentLang(), 'accessibility'));
}

export default async function AccessibilityPage() {
  const { name } = siteConfig();
  const lang = await currentLang();
  return (
    <div className="wrap body-html" style={{ paddingBottom: '3rem' }}>
      <header className="page-head"><h1>{t(lang, 'accessibility')}</h1></header>
      <p>{t(lang, 'a11yP1', name)}</p>
      <p>{t(lang, 'a11yP2')}</p>
      <p>{t(lang, 'a11yP3')}</p>
    </div>
  );
}
