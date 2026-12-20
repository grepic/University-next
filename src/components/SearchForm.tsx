import { localPath, t, type Lang } from '@/lib/i18n';

export function SearchForm({ id = 'q', defaultValue = '', label, lang = 'en' }: { id?: string; defaultValue?: string; label?: string; lang?: Lang }) {
  return (
    <form className="k-search search-form" role="search" action={localPath(lang, '/search')}>
      <label className="visually-hidden" htmlFor={id}>{label ?? t(lang, 'searchSite')}</label>
      <input id={id} name="q" type="search" defaultValue={defaultValue} placeholder={t(lang, 'searchPlaceholder')} />
      <button type="submit">{t(lang, 'search')}</button>
    </form>
  );
}
