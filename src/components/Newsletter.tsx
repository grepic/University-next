'use client';

import { useActionState } from 'react';
import { subscribe, type SignupState } from '@/app/actions';
import { hasText, t, type Lang } from '@/lib/i18n';

/** Email updates sign-up. The CMS sends a confirmation email before anything else. */
export function Newsletter({ lang = 'en' }: { lang?: Lang }) {
  const [state, action, pending] = useActionState<SignupState, FormData>(subscribe, { status: 'idle', error: '' });
  const err = state.error && (hasText(`err.${state.error}`) ? t(lang, `err.${state.error}`) : t(lang, 'err.failed'));
  return (
    <div className="newsletter">
      <strong>{t(lang, 'newsletter')}</strong>
      {state.status === 'sent' ? (
        <p role="status">{t(lang, 'subscribed')}</p>
      ) : (
        <form action={action} noValidate>
          <p className="hp" aria-hidden="true"><label>Website <input type="text" name="website" tabIndex={-1} autoComplete="off" /></label></p>
          <label htmlFor="nl-email">{t(lang, 'email')}</label>
          {err && <span className="field-error" id="nl-email-err">{err}</span>}
          <span className="inline-form">
            <input id="nl-email" name="email" type="email" inputMode="email" autoComplete="email" required aria-invalid={err ? true : undefined} aria-describedby={err ? 'nl-email-err' : undefined} />
            <button className="button" type="submit" disabled={pending}>{t(lang, 'signUp')}</button>
          </span>
          <label className="consent"><input type="checkbox" name="consent" value="1" required /> {t(lang, 'newsletterConsent')}</label>
        </form>
      )}
    </div>
  );
}
