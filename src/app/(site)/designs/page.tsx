import type { Metadata } from 'next';
import Link from 'next/link';
import { THEMES, THEME_LABELS, THEME_NOTES } from '@/lib/config';

export const metadata: Metadata = { title: 'Designs' };

export default function DesignsPage() {
  return (
    <div className="wrap">
      <header className="page-head">
        <h1>Designs</h1>
        <p className="lead">The same content in each design. Set UNI_THEME to choose one.</p>
      </header>
      <div className="design-grid">
        {THEMES.map((t) => (
          <article key={t} className="design-card">
            <iframe src={`/preview/${t}`} title={`${THEME_LABELS[t]} preview`} loading="lazy" />
            <div>
              <h2><Link href={`/preview/${t}`}>{THEME_LABELS[t]}</Link></h2>
              <p>{THEME_NOTES[t]}</p>
              <code>UNI_THEME={t}</code>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
