import { describe, expect, it } from 'vitest';
import { sectionByPath } from '../src/lib/sections';
import { DrupalSource, drupalField } from '../src/lib/sources/drupal';
import { WordPressSource } from '../src/lib/sources/wordpress';
import { DemoSource } from '../src/lib/sources/demo';

const events = sectionByPath('events')!;
const now = new Date('2027-01-10T12:00:00Z');

function fakeFetch(routes: Record<string, unknown>) {
  const calls: string[] = [];
  const fn = async (url: string) => {
    calls.push(url);
    const key = Object.keys(routes).find((k) => url.includes(k));
    return new Response(key ? JSON.stringify(routes[key]) : '{}', { status: key ? 200 : 404 });
  };
  return { fn, calls };
}

describe('WordPressSource', () => {
  const posts = [
    {
      id: 7, slug: 'jazz-night', date: '2027-01-01T10:00:00',
      title: { rendered: 'Jazz &amp; Blues Night' }, excerpt: { rendered: '<p>Live music.</p>' }, content: { rendered: '<p>Body</p>' },
      meta: { uni_start: '2027-01-20T19:00', uni_location: 'Town Hall', uni_cost: '' },
      _embedded: { 'wp:term': [[{ name: 'Music', taxonomy: 'uni_event_type' }, { name: 'Ignored', taxonomy: 'post_tag' }]] },
    },
    { id: 8, slug: 'old', date: '2026-12-01T10:00:00', title: { rendered: 'Old event' }, meta: { uni_start: '2026-12-05T19:00' } },
  ];

  it('normalises posts and lists only upcoming events', async () => {
    const { fn, calls } = fakeFetch({ '/wp-json/wp/v2/uni_event': posts });
    const src = new WordPressSource({ baseUrl: 'https://cms.test/', fetch: fn, timeZone: 'America/Chicago' });
    const items = await src.list(events, { now });
    expect(calls[0]).toContain('https://cms.test/wp-json/wp/v2/uni_event?');
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({
      slug: 'jazz-night', title: 'Jazz & Blues Night', summary: 'Live music.',
      fields: { start: '2027-01-20T19:00', location: 'Town Hall' }, terms: ['Music'],
    });
    expect(items[0].fields.cost).toBeUndefined();
  });

  it('maps search results to sections', async () => {
    const { fn } = fakeFetch({ '/uni/v1/search': { results: [{ id: 3, title: 'Pay a bill', url: 'https://cms.test/services/pay-a-bill/', type: 'uni_service', excerpt: 'Pay online' }] } });
    const hits = await new WordPressSource({ baseUrl: 'https://cms.test', fetch: fn }).search('pay');
    expect(hits[0]).toMatchObject({ section: 'services', slug: 'pay-a-bill' });
  });

  it('returns nothing when a feature is switched off (404)', async () => {
    const { fn } = fakeFetch({});
    expect(await new WordPressSource({ baseUrl: 'https://cms.test', fetch: fn }).list(events)).toEqual([]);
  });
});

describe('DrupalSource', () => {
  const doc = {
    data: [{
      type: 'node--uni_event', id: 'uuid-1',
      attributes: {
        title: 'Jazz Night', drupal_internal__nid: 42, created: '2027-01-01T10:00:00-06:00',
        field_uni_summary: 'Live music.', field_uni_body: { value: '<p>x</p>', processed: '<p>Body</p>' },
        field_event_start: '2027-01-20T19:00:00-06:00', field_event_location: 'Town Hall',
        field_event_registration_url: { uri: 'https://tickets.test', title: '' },
      },
      relationships: { field_event_type: { data: [{ type: 'taxonomy_term--uni_event_type', id: 't1' }] } },
    }],
    included: [{ type: 'taxonomy_term--uni_event_type', id: 't1', attributes: { name: 'Music' } }],
  };

  it('normalises JSON:API resources', async () => {
    const { fn, calls } = fakeFetch({ '/jsonapi/node/uni_event': doc });
    const items = await new DrupalSource({ baseUrl: 'https://d.test', fetch: fn }).list(events, { now });
    expect(calls[0]).toContain('include=field_event_type');
    expect(items[0]).toMatchObject({
      slug: '42', title: 'Jazz Night', bodyHtml: '<p>Body</p>', terms: ['Music'],
      fields: { start: '2027-01-20T19:00:00-06:00', location: 'Town Hall', registration_url: 'https://tickets.test' },
    });
  });

  it('looks up detail pages by node id only', async () => {
    const { fn, calls } = fakeFetch({ '/jsonapi/node/uni_event': doc });
    const src = new DrupalSource({ baseUrl: 'https://d.test', fetch: fn });
    expect(await src.get(events, 'drop-table')).toBeNull();
    expect(calls).toHaveLength(0);
    expect((await src.get(events, '42'))?.title).toBe('Jazz Night');
    expect(calls[0]).toContain('filter%5Bdrupal_internal__nid%5D=42');
  });

  it('uses the same field names as uni_core', () => {
    expect(drupalField('uni_event', 'start')).toBe('field_event_start');
    expect(drupalField('uni_property', 'brochure').length).toBeLessThanOrEqual(32);
  });
});

describe('DemoSource', () => {
  it('has content for every section and an active alert', async () => {
    const src = new DemoSource(now);
    for (const path of ['news', 'events', 'services', 'degrees', 'courses']) {
      expect((await src.list(sectionByPath(path)!)).length).toBeGreaterThan(0);
    }
    expect((await src.alerts()).length).toBe(1);
    expect(await src.alerts(new Date(now.getTime() + 5 * 86400000))).toEqual([]);
  });
});

describe('company sections and email updates', () => {
  it('shows testimonials only with consent and maps checkboxes', async () => {
    const { DemoSource } = await import('../src/lib/sources/demo');
    const { sectionByPath } = await import('../src/lib/sections');
    const src = new DemoSource();
    const quotes = await src.list(sectionByPath('testimonials')!);
    expect(quotes.length).toBe(2);
    expect(quotes.every((q) => q.fields.consent === '1')).toBe(true);
  });
  it('reads Drupal booleans as checkbox values', async () => {
    const { DrupalSource } = await import('../src/lib/sources/drupal');
    const { sectionByPath } = await import('../src/lib/sections');
    const body = { data: [
      { type: 'node--uni_testimonial', id: 'a', attributes: { title: 'Yes', drupal_internal__nid: 1, field_testimonial_person: 'A', field_testimonial_consent: true } },
      { type: 'node--uni_testimonial', id: 'b', attributes: { title: 'No', drupal_internal__nid: 2, field_testimonial_person: 'B', field_testimonial_consent: false } },
    ] };
    const src = new DrupalSource({ baseUrl: 'https://cms.test', fetch: async () => new Response(JSON.stringify(body)) });
    expect((await src.list(sectionByPath('testimonials')!)).map((i) => i.title)).toEqual(['Yes']);
  });
  it('posts sign-ups with consent to each CMS', async () => {
    const { DrupalSource } = await import('../src/lib/sources/drupal');
    const { WordPressSource } = await import('../src/lib/sources/wordpress');
    const calls: Array<[string, string]> = [];
    const fetchFn = async (u: string, init?: RequestInit) => { calls.push([u, String(init?.body)]); return new Response('{"ok":true,"errors":{}}', { status: 201 }); };
    expect((await new WordPressSource({ baseUrl: 'https://wp.test', fetch: fetchFn }).subscribe('a@b.org', ['news'])).ok).toBe(true);
    expect((await new DrupalSource({ baseUrl: 'https://cms.test', fetch: fetchFn }).subscribe('a@b.org', ['events'])).ok).toBe(true);
    expect(calls[0]).toEqual(['https://wp.test/wp-json/uni/v1/subscribe', '{"email":"a@b.org","lists":["news"],"consent":"1"}']);
    expect(calls[1][0]).toBe('https://cms.test/api/uni/subscribe?_format=json');
    const fail = async () => new Response('{"ok":false,"errors":{"consent":"consent_required"}}', { status: 422 });
    expect((await new WordPressSource({ baseUrl: 'https://wp.test', fetch: fail }).subscribe('a@b.org', [])).errors).toEqual({ consent: 'consent_required' });
  });
});
