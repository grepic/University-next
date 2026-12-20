import type { Metadata } from 'next';
import Link from 'next/link';
import { Experts } from '@/components/UniversityPages';
import { t } from '@/lib/i18n';
import { currentLang, i18n } from '@/lib/lang';
import { pageMeta } from '@/lib/seo';

export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  const lang = await currentLang();
  return pageMeta('/experts', t(lang, 'experts'), t(lang, 'expertsIntro'));
}

/** Find an expert: faculty available to talk to the media. */
export default async function ExpertsPage() {
  const { lang, lp } = await i18n();
  return (
    <div className="wrap">
      <header className="page-head">
        <nav className="breadcrumb" aria-label={t(lang, 'breadcrumb')}><Link href={lp('/')}>{t(lang, 'home')}</Link></nav>
        <h1>{t(lang, 'experts')}</h1>
        <p className="lead">{t(lang, 'expertsIntro')}</p>
      </header>
      <div style={{ paddingBottom: '3rem' }}><Experts lang={lang} /></div>
    </div>
  );
}
