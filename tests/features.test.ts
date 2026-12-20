import { describe, expect, it } from 'vitest';
import { sectionByPath, SLIDE_SECTION } from '../src/lib/sections';
import { arrange, toFormDef, toRedirect } from '../src/lib/sources/common';
import { DemoSource } from '../src/lib/sources/demo';
import { DrupalSource } from '../src/lib/sources/drupal';
import { WordPressSource } from '../src/lib/sources/wordpress';
import { ics } from '../src/lib/ics';
import { rss } from '../src/lib/rss';
import { mapEmbed, progress, shareLinks, socialProfiles } from '../src/lib/share';
import { siteConfig } from '../src/lib/config';
import type { Item } from '../src/lib/types';

const now = new Date('2027-01-10T12:00:00Z');

function fakeFetch(routes: Record<string, { status?: number; body: unknown }>) {
  const calls: Array<{ url: string; init?: RequestInit }> = [];
  const fn = async (url: string, init?: RequestInit) => {
    calls.push({ url, init });
    const key = Object.keys(routes).find((k) => url.includes(k));
    return new Response(key ? JSON.stringify(routes[key].body) : '{}', { status: key ? routes[key].status ?? 200 : 404 });
  };
  return { fn, calls };
}

const item = (fields: Record<string, string>, title = 'x'): Item => ({ id: title, slug: title, section: 's', title, summary: '', bodyHtml: '', published: '', fields, terms: [] });

describe('new city sections', () => {
  it('exist with the CMS machine names', () => {
    expect(sectionByPath('facilities')?.type).toBe('uni_facility');
    expect(sectionByPath('programs')?.type).toBe('uni_program');
    expect(sectionByPath('boards')?.type).toBe('uni_board');
    expect(sectionByPath('give')?.type).toBe('uni_campaign');
    expect(sectionByPath('history')?.type).toBe('uni_milestone');
  });

  it('keeps a program listed until its end date, not its start', () => {
    const programs = sectionByPath('programs')!;
    const list = arrange([item({ start: '2026-12-01', end: '2027-02-01' }, 'running'), item({ start: '2026-10-01', end: '2026-11-01' }, 'over')], programs, { now }, 'UTC');
    expect(list.map((i) => i.title)).toEqual(['running']);
  });

  it('orders the timeline by year and slides by weight', () => {
    const history = sectionByPath('history')!;
    expect(arrange([item({ year: '1903' }, 'c'), item({ year: '1852' }, 'a')], history, {}, 'UTC').map((i) => i.title)).toEqual(['a', 'c']);
    expect(arrange([item({ weight: '2' }, 'b'), item({ weight: '1' }, 'a')], SLIDE_SECTION, {}, 'UTC').map((i) => i.title)).toEqual(['a', 'b']);
  });
});

describe('forms from the CMS', () => {
  const def = { id: 12, title: 'Book the pavilion', intro: 'We reply in 2 days.', full: false, fields: [
    { type: 'text', label: 'Your name', name: 'your_name', required: true, options: [] },
    { type: 'select', label: 'Problem', name: 'problem', required: true, options: ['Pothole', 'Streetlight'] },
    { type: 'script', label: 'Bad', name: 'x', required: false, options: [] },
    { type: 'text', label: 'Bad name', name: '../x', required: false, options: [] },
  ] };

  it('keeps only known field types and safe names', () => {
    const f = toFormDef(def)!;
    expect(f.id).toBe('12');
    expect(f.fields.map((x) => x.name)).toEqual(['your_name', 'problem']);
    expect(toFormDef({ nope: 1 })).toBeNull();
  });

  it('reads and sends WordPress forms', async () => {
    const { fn, calls } = fakeFetch({ '/wp-json/uni/v1/forms/12': { body: def } });
    const wp = new WordPressSource({ baseUrl: 'https://cms.test', fetch: fn });
    expect((await wp.form('12'))?.fields).toHaveLength(2);
    expect(await wp.form('../etc')).toBeNull();
    await wp.submitForm('12', { your_name: 'Ana' });
    expect(calls[1].init?.method).toBe('POST');
    expect(JSON.parse(String(calls[1].init?.body))).toEqual({ values: { your_name: 'Ana' } });
  });

  it('maps Drupal validation errors and the language prefix', async () => {
    const { fn, calls } = fakeFetch({ '/api/uni/forms/5': { status: 422, body: { ok: false, errors: { your_name: 'Enter your name' } } } });
    const d = new DrupalSource({ baseUrl: 'https://cms.test', fetch: fn, lang: 'es', defaultLang: 'en' });
    expect(await d.submitForm('5', {})).toEqual({ ok: false, errors: { your_name: 'Enter your name' }, message: undefined });
    await d.form('5');
    expect(calls[1].url).toBe('https://cms.test/es/api/uni/forms/5');
  });

  it('reads a Drupal form reference as the form node id', () => {
    const d = new DrupalSource({ baseUrl: 'https://cms.test' });
    const res = { type: 'node--uni_facility', id: 'u', attributes: { title: 'Pavilion', drupal_internal__nid: 3, field_facility_lat: 41.8 },
      relationships: { field_facility_form: { data: { type: 'node--uni_form', id: 'f', meta: { drupal_internal__target_id: 9 } } } } };
    const out = d.normalize(res, sectionByPath('facilities')!);
    expect(out.fields).toMatchObject({ form: '9', lat: '41.8' });
  });

  it('demo form validates', async () => {
    const demo = new DemoSource(now);
    expect((await demo.submitForm('1', {})).ok).toBe(false);
    expect((await demo.submitForm('1', { your_name: 'Ana', email: 'ana@example.com' })).ok).toBe(true);
  });
});

describe('slides images', () => {
  it('uses the WordPress featured image and the Drupal image field with its alt text', () => {
    const wp = new WordPressSource({ baseUrl: 'https://cms.test' });
    const s = wp.normalize({ id: 1, slug: 's', date: '', title: { rendered: 'Market' }, meta: { uni_link: '/events', uni_alt: 'Stalls' },
      _embedded: { 'wp:featuredmedia': [{ source_url: 'https://cms.test/m.jpg', alt_text: 'x' }] } }, SLIDE_SECTION);
    expect(s.fields).toMatchObject({ image: 'https://cms.test/m.jpg', alt: 'Stalls', link: '/events' });
    const d = new DrupalSource({ baseUrl: 'https://cms.test' });
    const r = d.normalize({ type: 'node--uni_slide', id: 'a', attributes: { title: 'Market' },
      relationships: { field_slide_image: { data: { type: 'file--file', id: 'img', meta: { alt: 'Stalls' } } } } }, SLIDE_SECTION,
      [{ type: 'file--file', id: 'img', attributes: { uri: { url: '/sites/default/files/m.jpg' } } }]);
    expect(r.fields).toMatchObject({ image: 'https://cms.test/sites/default/files/m.jpg', alt: 'Stalls' });
  });
});

describe('redirects from the old site', () => {
  it('follows only site paths and https targets', () => {
    expect(toRedirect({ target: '/departments/parks', code: 301 })).toEqual({ target: '/departments/parks', code: 301 });
    expect(toRedirect({ target: '//evil.test/x', code: 301 })).toBeNull();
    expect(toRedirect({ target: 'javascript:alert(1)' })).toBeNull();
    expect(toRedirect({ target: 'https://county.edu/x', code: 999 })?.code).toBe(301);
  });

  it('asks the CMS', async () => {
    const { fn, calls } = fakeFetch({ '/wp-json/uni/v1/redirect': { body: { target: '/news', code: 302 } } });
    const wp = new WordPressSource({ baseUrl: 'https://cms.test', fetch: fn });
    expect(await wp.redirect('/index.php/News')).toEqual({ target: '/news', code: 302 });
    expect(calls[0].url).toContain('path=%2Findex.php%2FNews');
    expect(await new DemoSource(now).redirect('/Departments/Parks.aspx')).toMatchObject({ code: 301 });
  });
});

describe('share, social, giving, map', () => {
  it('makes plain share links', () => {
    const links = shareLinks('https://city.edu/a b', 'Road & bridge');
    expect(links.map((l) => l.name)).toEqual(['Email', 'Facebook', 'X', 'LinkedIn', 'Nextdoor']);
    expect(links[1].url).toBe('https://www.facebook.com/sharer/sharer.php?u=https%3A%2F%2Fcity.edu%2Fa%20b');
  });
  it('names social profiles and drops non-https', () => {
    expect(socialProfiles('https://www.facebook.com/city, http://x.com/a\nhttps://bsky.app/profile/c')).toEqual([
      { name: 'Facebook', url: 'https://www.facebook.com/city' }, { name: 'Bluesky', url: 'https://bsky.app/profile/c' },
    ]);
  });
  it('computes progress and a map embed', () => {
    expect(progress(50000, 31500)).toBe(63);
    expect(progress(0, 5)).toBe(0);
    expect(progress(100, 500)).toBe(100);
    expect(mapEmbed('41.8781', '-87.6298')?.embed).toContain('marker=41.8781,-87.6298');
    expect(mapEmbed('200', '0')).toBeNull();
    expect(mapEmbed('', '')).toBeNull();
  });
});

describe('calendar and RSS files', () => {
  it('writes an event in UTC with escaped text', () => {
    const out = ics({ uid: 'e1@city.edu', title: 'Council; budget, vote', start: '2027-01-20T18:30', location: 'City Hall' }, 'America/Chicago', now)!;
    expect(out).toContain('DTSTART:20270121T003000Z');
    expect(out).toContain('DTEND:20270121T013000Z');
    expect(out).toContain('SUMMARY:Council\\; budget\\, vote');
    expect(out.endsWith('\r\n')).toBe(true);
  });
  it('writes a program as all-day dates', () => {
    const out = ics({ uid: 'p', title: 'Swim', start: '2027-02-01', end: '2027-03-01' }, 'UTC', now)!;
    expect(out).toContain('DTSTART;VALUE=DATE:20270201');
    expect(out).toContain('DTEND;VALUE=DATE:20270302');
  });
  it('escapes RSS', () => {
    const x = rss({ title: 'A & B', link: 'https://c', description: '', items: [{ title: '<b>', link: 'https://c/1', description: '', published: '2027-01-01T00:00:00Z', guid: 'g' }] });
    expect(x).toContain('<title>A &amp; B</title>');
    expect(x).toContain('<title>&lt;b&gt;</title>');
    expect(x).toContain('<pubDate>Fri, 01 Jan 2027 00:00:00 GMT</pubDate>');
  });
});

describe('config switches', () => {
  it('reads slides, social, translate and GA4', () => {
    const c = siteConfig({ UNI_SOURCE: 'wordpress', UNI_SLIDES: '0', UNI_TRANSLATE: 'es,vi"><x', UNI_GA_ID: 'G-ABC1234', UNI_SOCIAL: 'https://facebook.com/c' });
    expect(c).toMatchObject({ slides: false, translate: 'es,vix', gaId: 'G-ABC1234', social: 'https://facebook.com/c' });
    expect(siteConfig({ UNI_GA_ID: 'UA-1"' }).gaId).toBe('');
  });
});
