import { formatDate } from '@/lib/dates';
import { fieldLabel, LOCALES, t } from '@/lib/i18n';
import { currentLang } from '@/lib/lang';
import { TIME_ZONE } from '@/lib/source';
import { HIDDEN_FIELD_TYPES, type Item, type Section } from '@/lib/types';

function isSafeUrl(value: string): boolean {
  return /^(https?:|mailto:|tel:|\/)/i.test(value);
}

export async function FieldList({ item, section }: { item: Item; section: Section }) {
  const lang = await currentLang();
  // Editorial switches are not shown to visitors.
  const rows = Object.entries(section.fields).filter(([key, def]) => item.fields[key] && !['consent', 'recommended', 'cta_label'].includes(key) && !(section.hidden ?? []).includes(key) && !HIDDEN_FIELD_TYPES.includes(def.type));
  if (!rows.length) return null;
  return (
    <dl className="fields">
      {rows.map(([key, def]) => {
        const v = item.fields[key];
        let out: React.ReactNode = v;
        if (def.type === 'date' || def.type === 'datetime') out = formatDate(v, TIME_ZONE, LOCALES[lang]);
        else if ((def.type === 'url' || def.type === 'attachment') && isSafeUrl(v)) out = <a href={v}>{def.type === 'attachment' ? t(lang, 'download') : t(lang, 'openLink')}</a>;
        else if (def.type === 'email') out = <a href={`mailto:${v}`}>{v}</a>;
        else if (def.type === 'tel') out = <a href={`tel:${v.replace(/[^\d+]/g, '')}`}>{v}</a>;
        else if (def.type === 'checkbox') out = v === '1' || v === 'true' ? t(lang, 'yes') : t(lang, 'no');
        return (
          <div key={key}>
            <dt>{fieldLabel(lang, key, def.label)}</dt>
            <dd>{out}</dd>
          </div>
        );
      })}
    </dl>
  );
}
