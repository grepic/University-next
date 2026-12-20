import Link from 'next/link';
import { localPath, t, type Lang } from '@/lib/i18n';
import type { Item } from '@/lib/types';
import { AUDIENCES, FORMAT_LABELS, LEVEL_LABELS, areasOf, audienceSlug, optionsOf } from '@/lib/university';

/** "Information for" links to each audience page. */
export function AudienceNav({ lang, present }: { lang: Lang; present?: string[] }) {
  const list = present ? AUDIENCES.filter((a) => present.includes(a)) : AUDIENCES;
  if (!list.length) return null;
  return (
    <nav className="audience-nav" aria-label={t(lang, 'informationFor')}>
      <ul>
        {list.map((a) => <li key={a}><Link href={localPath(lang, `/for/${audienceSlug(a)}`)}>{a}</Link></li>)}
      </ul>
    </nav>
  );
}

/** Program finder form; a plain GET form, so it works without JavaScript. */
export function ProgramFinder({ lang, degrees, values = {}, action = '/degrees' }: { lang: Lang; degrees: Item[]; values?: Record<string, string>; action?: string }) {
  const levels = optionsOf(degrees, 'level');
  const formats = optionsOf(degrees, 'format');
  const areas = areasOf(degrees);
  return (
    <form className="program-finder" role="search" method="get" action={localPath(lang, action)} aria-label={t(lang, 'findProgram')}>
      <p><label htmlFor="pf-q">{t(lang, 'keyword')}</label><input id="pf-q" name="q" type="search" defaultValue={values.q ?? ''} /></p>
      <p>
        <label htmlFor="pf-level">{t(lang, 'field.level')}</label>
        <select id="pf-level" name="level" defaultValue={values.level ?? ''}>
          <option value="">{t(lang, 'any')}</option>
          {levels.map((l) => <option key={l} value={l}>{LEVEL_LABELS[l] ?? l}</option>)}
        </select>
      </p>
      <p>
        <label htmlFor="pf-format">{t(lang, 'field.format')}</label>
        <select id="pf-format" name="format" defaultValue={values.format ?? ''}>
          <option value="">{t(lang, 'any')}</option>
          {formats.map((f) => <option key={f} value={f}>{FORMAT_LABELS[f] ?? f}</option>)}
        </select>
      </p>
      <p>
        <label htmlFor="pf-area">{t(lang, 'areaOrCollege')}</label>
        <select id="pf-area" name="area" defaultValue={values.area ?? ''}>
          <option value="">{t(lang, 'any')}</option>
          {areas.map((a) => <option key={a} value={a}>{a}</option>)}
        </select>
      </p>
      <p><button type="submit">{t(lang, 'findPrograms')}</button></p>
    </form>
  );
}
