import Link from 'next/link';
import { localPath, t, type Lang } from '@/lib/i18n';
import { localSource } from '@/lib/lang';
import { sectionByPath } from '@/lib/sections';
import { isOn } from '@/lib/university';

const KINDS: Array<[string, string]> = [
  ['consumer_info', 'Consumer information'],
  ['cost_attendance', 'Cost of attendance and net price calculator'],
  ['financial_value', 'Financial value transparency'],
  ['outcomes', 'Graduation, retention and outcomes'],
  ['clery', 'Annual Security and Fire Safety Report (Clery Act)'],
  ['title_ix', 'Title IX and nondiscrimination'],
  ['accreditation', 'Accreditation'],
  ['state_authorization', 'State authorization and professional licensure'],
  ['aba_509', 'ABA Standard 509 information (law schools)'],
  ['ferpa', 'Student records (FERPA)'],
  ['privacy', 'Privacy'],
  ['accessibility', 'Accessibility'],
  ['other', 'Other required information'],
];

/** Required disclosures grouped by requirement, with the date each was updated. */
export async function DisclosureHub({ lang }: { lang: Lang }) {
  const section = sectionByPath('disclosures');
  if (!section) return null;
  const items = await (await localSource()).list(section).catch(() => []);
  if (!items.length) return <p>{t(lang, 'nothingYet')}</p>;
  return (
    <div className="disclosures">
      {KINDS.map(([kind, label]) => {
        const list = items.filter((i) => (i.fields.kind || 'other') === kind);
        if (!list.length) return null;
        return (
          <section key={kind}>
            <h2>{label}</h2>
            <ul>
              {list.map((i) => {
                const href = /^https:\/\//.test(i.fields.file ?? '') ? i.fields.file : /^https:\/\//.test(i.fields.url ?? '') ? i.fields.url : localPath(lang, `/disclosures/${encodeURIComponent(i.slug)}`);
                return (
                  <li key={i.id}>
                    <a href={href}>{i.title}</a>
                    {i.fields.updated && <span className="meta"> {t(lang, 'field.updated')}: {i.fields.updated.slice(0, 10)}</span>}
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

/** Faculty available to talk to the media, with their areas of expertise. */
export async function Experts({ lang }: { lang: Lang }) {
  const section = sectionByPath('directory');
  if (!section) return null;
  const people = (await (await localSource()).list(section).catch(() => [])).filter((p) => isOn(p.fields.media_expert));
  if (!people.length) return <p>{t(lang, 'nothingYet')}</p>;
  return (
    <ul className="experts">
      {people.map((p) => (
        <li key={p.id}>
          <Link href={localPath(lang, `/directory/${encodeURIComponent(p.slug)}`)}>{p.title}</Link>
          {p.fields.job_title && <span> {p.fields.job_title}</span>}
          {p.terms.length > 0 && <span className="meta"> · {p.terms.join(', ')}</span>}
        </li>
      ))}
    </ul>
  );
}
