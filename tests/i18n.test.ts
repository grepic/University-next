import { describe, expect, it } from 'vitest';
import { fieldLabel, languages, localPath, stripLang, t } from '../src/lib/i18n';
import { section } from './helpers';
import { DrupalSource } from '../src/lib/sources/drupal';
import { WordPressSource } from '../src/lib/sources/wordpress';

describe('languages', () => {
  it('reads UNI_LANGUAGES with the first as default', () => {
    expect(languages({})).toEqual(['en']);
    expect(languages({ UNI_LANGUAGES: 'en, es, fr' })).toEqual(['en', 'es']);
  });
  it('strips and adds the Spanish prefix', () => {
    const langs = languages({ UNI_LANGUAGES: 'en,es' });
    expect(stripLang('/es/events/5', langs)).toEqual({ lang: 'es', path: '/events/5', redirect: false });
    expect(stripLang('/es', langs)).toEqual({ lang: 'es', path: '/', redirect: false });
    expect(stripLang('/en/events', langs)).toEqual({ lang: 'en', path: '/events', redirect: true });
    expect(stripLang('/es/events', ['en'])).toEqual({ lang: 'en', path: '/es/events', redirect: false });
    expect(localPath('es', '/events', langs)).toBe('/es/events');
    expect(localPath('es', '/', langs)).toBe('/es');
    expect(localPath('en', '/events', langs)).toBe('/events');
  });
  it('translates interface texts and field labels', () => {
    expect(t('es', 'section.meetings')).toBe('Reuniones de la junta');
    expect(t('es', 'grow', 'Riverton')).toBe('Haga crecer su negocio en Riverton');
    expect(fieldLabel('es', 'closing_date', 'Closes')).toBe('Cierra');
    expect(fieldLabel('en', 'start', 'Date')).toBe('Date');
    expect(fieldLabel('es', 'unknown_key', 'Custom')).toBe('Custom');
  });
});

describe('sources in Spanish', () => {
  it('asks Drupal under /es and WordPress with ?lang=es', async () => {
    const urls: string[] = [];
    const fetchFn = async (u: string) => { urls.push(u); return new Response(u.includes('wp-json') ? '[]' : JSON.stringify({ data: [], results: [] })); };
    const events = section('events');
    await new DrupalSource({ baseUrl: 'https://cms.test', fetch: fetchFn, lang: 'es', defaultLang: 'en' }).list(events);
    await new DrupalSource({ baseUrl: 'https://cms.test', fetch: fetchFn, lang: 'es', defaultLang: 'en' }).search('permit');
    await new DrupalSource({ baseUrl: 'https://cms.test', fetch: fetchFn, lang: 'en', defaultLang: 'en' }).list(events);
    await new WordPressSource({ baseUrl: 'https://wp.test', fetch: fetchFn, lang: 'es', defaultLang: 'en' }).list(events);
    expect(urls[0]).toMatch(/^https:\/\/cms\.test\/es\/jsonapi\/node\/uni_event\?/);
    expect(urls[1]).toMatch(/^https:\/\/cms\.test\/es\/api\/uni\/search\?/);
    expect(urls[2]).toMatch(/^https:\/\/cms\.test\/jsonapi\//);
    expect(urls[3]).toContain('lang=es');
  });
});
