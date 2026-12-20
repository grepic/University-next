import { toInstant } from './dates';

function esc(s: string): string {
  return s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
}

function stamp(d: Date): string {
  return d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
}

/** Folds lines longer than 75 octets, as RFC 5545 asks. */
function fold(line: string): string {
  const out: string[] = [];
  let rest = line;
  while (Buffer.byteLength(rest) > 75) {
    let cut = 75;
    while (Buffer.byteLength(rest.slice(0, cut)) > 75) cut--;
    out.push(rest.slice(0, cut));
    rest = ' ' + rest.slice(cut);
  }
  out.push(rest);
  return out.join('\r\n');
}

export interface IcsEvent {
  uid: string;
  title: string;
  start: string;
  end?: string;
  location?: string;
  description?: string;
  url?: string;
}

/** One calendar file for an event, meeting or program ("Add to calendar"). */
export function ics(event: IcsEvent, timeZone: string, now = new Date()): string | null {
  const allDay = /^\d{4}-\d{2}-\d{2}$/.test(event.start);
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//university-next//EN', 'CALSCALE:GREGORIAN', 'BEGIN:VEVENT', `UID:${esc(event.uid)}`, `DTSTAMP:${stamp(now)}`];
  if (allDay) {
    lines.push(`DTSTART;VALUE=DATE:${event.start.replace(/-/g, '')}`);
    const endDay = event.end && /^\d{4}-\d{2}-\d{2}$/.test(event.end) ? event.end : event.start;
    const next = new Date(`${endDay}T00:00:00Z`);
    next.setUTCDate(next.getUTCDate() + 1);
    lines.push(`DTEND;VALUE=DATE:${next.toISOString().slice(0, 10).replace(/-/g, '')}`);
  } else {
    const start = toInstant(event.start, timeZone);
    if (!start) return null;
    const end = toInstant(event.end, timeZone) ?? new Date(start.getTime() + 3600000);
    lines.push(`DTSTART:${stamp(start)}`, `DTEND:${stamp(end)}`);
  }
  lines.push(`SUMMARY:${esc(event.title)}`);
  if (event.location) lines.push(`LOCATION:${esc(event.location)}`);
  if (event.description) lines.push(`DESCRIPTION:${esc(event.description)}`);
  if (event.url) lines.push(`URL:${event.url}`);
  lines.push('END:VEVENT', 'END:VCALENDAR');
  return lines.map(fold).join('\r\n') + '\r\n';
}
