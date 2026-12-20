import Link from 'next/link';
import { t, type Lang } from '@/lib/i18n';
import { localSource } from '@/lib/lang';
import { sectionByPath } from '@/lib/sections';
import { mapEmbed, progress, shareLinks } from '@/lib/share';
import type { Item, Section } from '@/lib/types';
import { CmsForm } from './CmsForm';
import { ItemList } from './ItemCard';

const CALENDAR = ['events', 'meetings', 'programs'];

/** What a detail page adds under the text: giving progress, a map, a form, meetings, calendar and share links. */
export async function DetailExtras({ item, section, url, lang }: { item: Item; section: Section; url: string; lang: Lang }) {
  const source = await localSource();
  const f = item.fields;
  const map = mapEmbed(f.lat ?? '', f.lng ?? '');
  const form = f.form ? await source.form(f.form) : null;
  let meetings: Item[] = [];
  const meetingSection = sectionByPath('meetings');
  if (section.path === 'boards' && meetingSection) {
    meetings = (await source.list(meetingSection, { upcoming: false })).filter((m) => m.terms.includes(item.title)).slice(0, 5);
  }
  const busy = section.path === 'facilities' ? await source.availability(item).catch(() => []) : [];
  const context = section.path === 'facilities' ? (source.name === 'drupal' ? item.slug : item.id) : '';
  const fmt = (v: string) => {
    if (!v) return '';
    const [d, time] = v.split('T');
    const day = new Date(`${d}T12:00:00Z`).toLocaleDateString(lang === 'es' ? 'es-US' : 'en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' });
    return time ? `${day} ${time.slice(0, 5)}` : day;
  };
  const goal = Number(f.goal ?? 0);
  const pct = progress(goal, Number(f.raised ?? 0));
  return (
    <>
      {goal > 0 && (
        <div className="uni-progress">
          <progress max={100} value={pct} aria-label={t(lang, 'raised')}>{pct}%</progress>
          <p>{t(lang, 'raisedOf', `$${Number(f.raised ?? 0).toLocaleString('en-US')} / $${goal.toLocaleString('en-US')} (${pct}%)`)}</p>
        </div>
      )}
      {section.path === 'give' && f.donate_url?.startsWith('https://') && (
        <p className="actions">
          <a className="button" href={f.donate_url} rel="noopener">{t(lang, 'donate')}</a>
          {f.monthly_url?.startsWith('https://') && <a className="button secondary" href={f.monthly_url} rel="noopener">{t(lang, 'field.monthly_url')}</a>}
        </p>
      )}
      {section.path === 'degrees' && (f.apply_url || f.info_url || f.visit_url) && (
        <p className="actions">
          {f.apply_url && <a className="button" href={f.apply_url}>{t(lang, 'applyNow')}</a>}
          {f.info_url && <a className="button secondary" href={f.info_url}>{t(lang, 'requestInfo')}</a>}
          {f.visit_url && <a className="button secondary" href={f.visit_url}>{t(lang, 'planVisit')}</a>}
        </p>
      )}
      {section.path === 'media' && f.audio_url?.startsWith('https://') && (
        <figure className="media-audio"><audio controls preload="none" src={f.audio_url} /></figure>
      )}
      {section.path === 'media' && f.transcript && (
        <details className="transcript"><summary>{t(lang, 'transcript')}</summary><p style={{ whiteSpace: 'pre-line' }}>{f.transcript}</p></details>
      )}
      {section.path === 'departments' && (
        <p><Link href={`/events?department=${encodeURIComponent(item.slug)}`}>{t(lang, 'departmentCalendar')}</Link></p>
      )}
      {section.path === 'facilities' && (
        <section className="availability" aria-labelledby="h-booked">
          <h2 id="h-booked">{t(lang, 'alreadyBooked')}</h2>
          {busy.length ? (
            <ul>{busy.map((b) => <li key={b.start + b.end}><time dateTime={b.start}>{fmt(b.start)}</time>{b.end && <> – {b.end.slice(0, 10) === b.start.slice(0, 10) ? b.end.slice(11, 16) : fmt(b.end)}</>}</li>)}</ul>
          ) : <p>{t(lang, 'noBookings')}</p>}
        </section>
      )}
      {map && (
        <figure className="map">
          <iframe title={t(lang, 'mapOf', item.title)} src={map.embed} loading="lazy" width="100%" height="320" style={{ border: 0 }} />
          <figcaption><a href={map.link}>{t(lang, 'openMap')}</a></figcaption>
        </figure>
      )}
      {form && (
        <section className="block-form" aria-labelledby="h-form">
          <h2 id="h-form">{form.title || t(lang, 'form')}</h2>
          <CmsForm def={form} lang={lang} context={context} />
        </section>
      )}
      {meetings.length > 0 && meetingSection && (
        <section aria-labelledby="h-meetings">
          <h2 id="h-meetings">{t(lang, 'recentMeetings')}</h2>
          <ItemList items={meetings} section={meetingSection} />
        </section>
      )}
      {CALENDAR.includes(section.path) && f.start && (
        <p><Link href={`/${section.path}/${encodeURIComponent(item.slug)}/event.ics`} prefetch={false}>{t(lang, 'addToCalendar')}</Link></p>
      )}
      <nav className="uni-share" aria-label={t(lang, 'share')}>
        <p className="uni-share-title">{t(lang, 'share')}</p>
        <ul>{shareLinks(url, item.title).map((l) => <li key={l.name}><a href={l.url} rel="noopener">{l.name}</a></li>)}</ul>
      </nav>
    </>
  );
}
