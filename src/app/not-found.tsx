import Link from 'next/link';
import { siteConfig } from '@/lib/config';
import { localPath, t } from '@/lib/i18n';
import { currentLang } from '@/lib/lang';

export default async function NotFound() {
  const { theme } = siteConfig();
  const lang = await currentLang();
  return (
    <div className="theme-root" data-theme={theme}>
      <main id="main" className="wrap" style={{ padding: '4rem 0' }}>
        <h1>{t(lang, 'notFound')}</h1>
        <p>{t(lang, 'notFoundText')} <Link href={localPath(lang, '/search')}>{t(lang, 'search')}</Link> · <Link href={localPath(lang, '/')}>{t(lang, 'home')}</Link></p>
      </main>
    </div>
  );
}
