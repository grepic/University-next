/**
 * Date helpers. Drupal's JSON:API returns datetimes with an offset;
 * WordPress meta stores wall-clock values ("2027-01-05T18:00") in the site's
 * time zone. Both are handled here.
 */

const OFFSET_RE = /(?:[zZ]|[+-]\d{2}:?\d{2})$/;

function parts(value: string): number[] | null {
  const m = value.match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2}))?)?/);
  return m ? m.slice(1).map((p) => (p === undefined ? 0 : Number(p))) : null;
}

/** Offset of a time zone from UTC, in minutes, at a given instant. */
function zoneOffset(instant: Date, timeZone: string): number {
  const f = new Intl.DateTimeFormat('en-US', {
    timeZone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
  });
  const p = Object.fromEntries(f.formatToParts(instant).map((x) => [x.type, x.value]));
  const asUtc = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second);
  return (asUtc - instant.getTime()) / 60000;
}

/** The instant a stored value stands for, or null if it is not a date. */
export function toInstant(value: string | undefined, timeZone: string): Date | null {
  if (!value) return null;
  if (OFFSET_RE.test(value)) {
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  const p = parts(value);
  if (!p) return null;
  const wall = Date.UTC(p[0], p[1] - 1, p[2], p[3], p[4], p[5]);
  // Two passes settle the offset around DST changes.
  let guess = wall - zoneOffset(new Date(wall), timeZone) * 60000;
  guess = wall - zoneOffset(new Date(guess), timeZone) * 60000;
  return new Date(guess);
}

export function isDateOnly(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value);
}

/** Human-readable date, or date and time, in the site's time zone. */
export function formatDate(value: string | undefined, timeZone: string, locale = 'en-US'): string {
  if (!value) return '';
  const dateOnly = isDateOnly(value);
  const instant = dateOnly ? new Date(`${value}T12:00:00Z`) : toInstant(value, timeZone);
  if (!instant) return value;
  return new Intl.DateTimeFormat(locale, {
    timeZone: dateOnly ? 'UTC' : timeZone,
    weekday: 'short', month: 'short', day: 'numeric', year: 'numeric',
    ...(dateOnly ? {} : { hour: 'numeric', minute: '2-digit' }),
  }).format(instant);
}
