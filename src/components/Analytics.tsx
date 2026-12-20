'use client';

import { useEffect, useState } from 'react';

declare global {
  interface Window { dataLayer?: unknown[]; gtag?: (...args: unknown[]) => void }
}

const KEY = 'uni-analytics-consent';

function load(id: string) {
  if (document.getElementById('uni-ga')) return;
  window.dataLayer = window.dataLayer ?? [];
  window.gtag = function gtag() { window.dataLayer!.push(arguments); };
  window.gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'granted' });
  window.gtag('js', new Date());
  window.gtag('config', id, { anonymize_ip: true });
  const s = document.createElement('script');
  s.id = 'uni-ga';
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`;
  document.head.appendChild(s);
}

/** GA4 with Consent Mode: nothing loads until the visitor presses Accept. Ads storage stays denied. */
export function Analytics({ id, text }: { id: string; text: { message: string; accept: string; decline: string } }) {
  const [choice, setChoice] = useState<string | null>('pending');
  useEffect(() => {
    const saved = localStorage.getItem(KEY);
    setChoice(saved);
    if (saved === 'yes') load(id);
  }, [id]);
  if (choice !== null) return null;
  const decide = (yes: boolean) => {
    localStorage.setItem(KEY, yes ? 'yes' : 'no');
    setChoice(yes ? 'yes' : 'no');
    if (yes) load(id);
  };
  return (
    <div className="consent-banner" role="region" aria-label={text.message}>
      <p>{text.message}</p>
      <button type="button" className="button" onClick={() => decide(true)}>{text.accept}</button>
      <button type="button" className="button button-secondary" onClick={() => decide(false)}>{text.decline}</button>
    </div>
  );
}
