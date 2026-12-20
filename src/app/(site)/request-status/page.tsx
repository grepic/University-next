import type { Metadata } from 'next';
import { isRef } from '@/lib/sources/common';
import { t } from '@/lib/i18n';
import { currentLang, localSource } from '@/lib/lang';
import { pageMeta } from '@/lib/seo';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  return { ...(await pageMeta('/request-status', t(await currentLang(), 'requestStatus'))), robots: { index: false } };
}

type Props = { searchParams: Promise<{ ref?: string }> };

/** Where a tracked request (311, permit, complaint) stands, by its reference number. No personal answers are shown. */
export default async function RequestStatusPage({ searchParams }: Props) {
  const lang = await currentLang();
  const ref = String((await searchParams).ref ?? '').trim().slice(0, 20);
  const status = ref && isRef(ref) ? await (await localSource()).requestStatus(ref).catch(() => null) : null;
  const day = (iso: string) => (iso ? new Date(iso).toLocaleDateString(lang === 'es' ? 'es-US' : 'en-US', { dateStyle: 'medium' }) : '');
  return (
    <div className="wrap" style={{ paddingBottom: '3rem' }}>
      <header className="page-head">
        <h1>{t(lang, 'requestStatus')}</h1>
        <p className="lead">{t(lang, 'requestStatusIntro')}</p>
      </header>
      <form method="get" className="cms-form" role="search">
        <div className="form-field">
          <label htmlFor="ref">{t(lang, 'refNumber')}</label>
          <span className="hint" id="ref-hint">{t(lang, 'refHint')}</span>
          <input id="ref" name="ref" defaultValue={ref} aria-describedby="ref-hint" autoComplete="off" />
        </div>
        <button className="button" type="submit">{t(lang, 'checkStatus')}</button>
      </form>
      {ref && !status && <p className="field-error" role="alert">{t(lang, 'refNotFound')}</p>}
      {status && (
        <div className="request-result" role="status">
          <dl>
            <dt>{t(lang, 'statusRequest')}</dt><dd>{status.form} {status.ref}</dd>
            <dt>{t(lang, 'statusLabel')}</dt><dd><strong>{status.label}</strong></dd>
            <dt>{t(lang, 'statusSent')}</dt><dd>{day(status.submitted)}</dd>
            <dt>{t(lang, 'statusUpdated')}</dt><dd>{day(status.updated)}</dd>
          </dl>
        </div>
      )}
    </div>
  );
}
