import { describe, expect, it } from 'vitest';
import { formatDate, toInstant } from '../src/lib/dates';

describe('dates', () => {
  it('reads wall-clock values in the site time zone', () => {
    expect(toInstant('2027-01-20T19:00', 'America/Chicago')?.toISOString()).toBe('2027-01-21T01:00:00.000Z');
    expect(toInstant('2027-07-20T19:00', 'America/Chicago')?.toISOString()).toBe('2027-07-21T00:00:00.000Z');
  });
  it('keeps explicit offsets', () => {
    expect(toInstant('2027-01-20T19:00:00-06:00', 'Europe/Prague')?.toISOString()).toBe('2027-01-21T01:00:00.000Z');
  });
  it('formats dates and datetimes', () => {
    expect(formatDate('2027-01-20', 'America/Chicago')).toBe('Wed, Jan 20, 2027');
    expect(formatDate('2027-01-20T19:00', 'America/Chicago')).toMatch(/Jan 20, 2027.*7:00\sPM/);
    expect(formatDate('', 'UTC')).toBe('');
  });
});
