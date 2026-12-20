import Link from 'next/link';
import { siteConfig } from '@/lib/config';
import { t } from '@/lib/i18n';
import { i18n } from '@/lib/lang';
import { socialProfiles } from '@/lib/share';
import { Analytics } from './Analytics';
import { Newsletter } from './Newsletter';
import { TranslateButton } from './TranslateButton';

export async function SiteFooter({ name }: { name: string }) {
  const { lang, lp } = await i18n();
  const c = siteConfig();
  const newsletter = c.newsletter;
  const profiles = socialProfiles(c.social);
  return (
    <footer className="site-footer">
      <div className="wrap">
        <div>
          <strong>{name}</strong>
          <p>City Hall, 100 Main Street</p>
        </div>
        <ul className="list" style={{ borderTop: 0 }}>
          <li style={{ border: 0, padding: 0 }}><Link href={lp('/search')}>{t(lang, 'search')}</Link></li>
          <li style={{ border: 0, padding: 0 }}><Link href={lp('/accessibility')}>{t(lang, 'accessibility')}</Link></li>
          <li style={{ border: 0, padding: 0 }}><Link href="/designs">{t(lang, 'designs')}</Link></li>
        </ul>
        {newsletter && <Newsletter lang={lang} />}
        {profiles.length > 0 && (
          <nav className="uni-social" aria-label={t(lang, 'followUs')}>
            <strong>{t(lang, 'followUs')}</strong>
            <ul>{profiles.map((p) => <li key={p.url}><a href={p.url} rel="noopener">{p.name}</a></li>)}</ul>
          </nav>
        )}
        {c.translate && <TranslateButton languages={c.translate} pageLanguage={lang} label={t(lang, 'translate')} note={t(lang, 'translateNote')} />}
      </div>
      {c.gaId && <Analytics id={c.gaId} text={{ message: t(lang, 'cookieMessage'), accept: t(lang, 'accept'), decline: t(lang, 'decline') }} />}
    </footer>
  );
}
