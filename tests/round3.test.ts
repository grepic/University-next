import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { demoContent, parseSpec, refOf, slugOf, when } from '../src/lib/demofile';
import { ICONS, ICON_NAMES } from '../src/lib/icons';
import { PAGE_SECTION, sectionByPath, STAT_SECTION } from '../src/lib/sections';
import { arrange, isRef, sendForm, toBusy, toFormDef, toQuickLinks, toStatus } from '../src/lib/sources/common';
import { DemoSource } from '../src/lib/sources/demo';
import { DrupalSource } from '../src/lib/sources/drupal';
import { WordPressSource } from '../src/lib/sources/wordpress';
import type { Item } from '../src/lib/types';

const now = new Date('2027-01-10T18:00:00Z');

function fakeFetch(routes: Record<string, { status?: number; body: unknown }>) {
  const calls: Array<{ url: string; init?: RequestInit }> = [];
  const fn = async (url: string, init?: RequestInit) => {
    calls.push({ url, init });
    const key = Object.keys(routes).find((k) => url.includes(k));
    return new Response(key ? JSON.stringify(routes[key].body) : '{}', { status: key ? routes[key].status ?? 200 : 404 });
  };
  return { fn, calls };
}

const item = (fields: Record<string, string>, title = 'x', id = title): Item => ({ id, slug: title, section: 's', title, summary: '', bodyHtml: '', published: '', fields, terms: [] });

describe('new sections', () => {
  it('match the CMS machine names', () => {
    expect(sectionByPath('media')?.type).toBe('uni_album');
    expect(sectionByPath('academic-calendar')?.type).toBe('uni_term_date');
    expect(sectionByPath('disclosures')?.type).toBe('uni_disclosure');
    expect(sectionByPath('businesses')).toBeUndefined();
    expect(sectionByPath('degrees')?.type).toBe('uni_degree');
    expect(sectionByPath('courses')?.type).toBe('uni_course');
    expect(sectionByPath('centers')?.type).toBe('uni_center');
    expect(sectionByPath('sponsors')?.type).toBe('uni_sponsor');
    expect(STAT_SECTION.type).toBe('uni_stat');
    expect(PAGE_SECTION.type).toBe('page');
    expect(sectionByPath('events')?.fields.department.type).toBe('post');
  });

  it('sorts courses by number and degrees by name', () => {
    const courses = arrange([item({ code: 'LAW 7800' }, 'b'), item({ code: 'LAW 5100' }, 'a'), item({ code: 'LAW 500' }, 'c')], sectionByPath('courses')!, {}, 'UTC');
    expect(courses.map((c) => c.fields.code)).toEqual(['LAW 500', 'LAW 5100', 'LAW 7800']);
    const biz = arrange([item({}, 'Zeta'), item({}, 'Alpha')], sectionByPath('degrees')!, {}, 'UTC');
    expect(biz.map((b) => b.title)).toEqual(['Alpha', 'Zeta']);
  });
});

describe('forms with files and reference numbers', () => {
  it('accepts file fields from the CMS', () => {
    const def = toFormDef({ id: 3, title: 'Report', fields: [{ type: 'file', name: 'photo', label: 'Photo' }, { type: 'evil', name: 'x', label: 'X' }] });
    expect(def?.fields.map((f) => f.type)).toEqual(['file']);
  });

  it('sends multipart when files are attached, JSON otherwise', async () => {
    const { fn, calls } = fakeFetch({ '/forms/3': { status: 201, body: { ok: true, errors: {}, message: 'Thanks', ref: '12-K7QF' } } });
    const file = new File(['jpeg'], 'hole.jpg', { type: 'image/jpeg' });
    const r = await sendForm(fn, 'https://cms/forms/3', { problem: 'Pothole' }, { photo: file }, '44');
    expect(r).toMatchObject({ ok: true, ref: '12-K7QF' });
    const body = calls[0].init?.body as FormData;
    expect(body).toBeInstanceOf(FormData);
    expect(JSON.parse(String(body.get('values')))).toEqual({ problem: 'Pothole' });
    expect((body.get('file_photo') as File).name).toBe('hole.jpg');
    expect(body.get('context')).toBe('44');
    await sendForm(fn, 'https://cms/forms/3', { a: '1' });
    expect(JSON.parse(String(calls[1].init?.body))).toEqual({ values: { a: '1' } });
  });

  it('drops a malformed reference number', async () => {
    const { fn } = fakeFetch({ '/forms/3': { status: 201, body: { ok: true, ref: '<script>' } } });
    expect((await sendForm(fn, 'https://cms/forms/3', {})).ref).toBeUndefined();
  });

  it('reads status, busy times and quick links safely', () => {
    expect(isRef('1234-K7QF')).toBe(true);
    expect(isRef('../etc')).toBe(false);
    expect(toStatus({ ref: '1-AAAA', status: 'done', label: 'Completed', form: 'Report' })?.label).toBe('Completed');
    expect(toStatus({ nope: 1 })).toBeNull();
    expect(toBusy({ busy: [{ start: '2027-02-01T10:00', end: '2027-02-01T12:00' }, { start: 'junk' }] })).toHaveLength(1);
    expect(toQuickLinks([{ label: 'Pay', url: '/pay', icon: 'pay' }, { label: 'Bad', url: 'javascript:alert(1)' }, { label: 'Ext', url: 'https://pay.example.com' }]).map((l) => l.label)).toEqual(['Pay', 'Ext']);
  });

  it('calls the right CMS routes', async () => {
    const wp = fakeFetch({ '/requests/12-K7QF': { body: { ref: '12-K7QF', status: 'new', label: 'Received' } }, '/facilities/7/availability': { body: { busy: [{ start: '2027-02-01T10:00', end: '' }] } }, '/quick-links': { body: [{ label: 'Pay', url: '/pay', icon: 'pay' }] }, 'wp/v2/pages': { body: [{ id: 9, slug: 'report-a-concern', date: '2027-01-01', title: { rendered: 'Report a concern' }, meta: { uni_form: '3' } }] } });
    const w = new WordPressSource({ baseUrl: 'https://wp', fetch: wp.fn });
    expect((await w.requestStatus('12-k7qf'))?.label).toBe('Received');
    expect(await w.requestStatus('nope')).toBeNull();
    expect(await w.availability(item({}, 'pavilion', '7'))).toHaveLength(1);
    expect((await w.quickLinks())[0].icon).toBe('pay');
    const page = await w.page('report-a-concern');
    expect(page?.fields.form).toBe('3');
    expect(wp.calls.some((c) => c.url.includes('/wp-json/wp/v2/pages?'))).toBe(true);

    const dr = fakeFetch({ '/api/uni/page': { body: { nid: 5, type: 'page' } }, 'jsonapi/node/page': { body: { data: [{ id: 'u', type: 'node--page', attributes: { title: 'About', drupal_internal__nid: 5 } }] } }, '/facilities/31/availability': { body: { busy: [] } } });
    const d = new DrupalSource({ baseUrl: 'https://dr', fetch: dr.fn });
    expect((await d.page('about'))?.title).toBe('About');
    await d.availability(item({}, '31', 'uuid-1'));
    expect(dr.calls.some((c) => c.url.includes('/api/uni/facilities/31/availability'))).toBe(true);
  });
});

describe('demo files', () => {
  it('resolves relative dates, references and form fields', () => {
    expect(when('today+3 18:30', now, 'America/Chicago')).toBe('2027-01-13T18:30');
    expect(when('today-1', now, 'America/Chicago')).toBe('2027-01-09');
    expect(when('plain', now, 'UTC')).toBe('plain');
    expect(refOf('@city-hall')).toBe('city-hall');
    expect(refOf('mail@x')).toBeNull();
    expect(slugOf({ title: 'Parks & Recreation' })).toBe('parks-recreation');
    const f = parseSpec('select | Problem | required | Pothole, Other\nfile | Photo\nbogus | x\ntext | Problem');
    expect(f.map((x) => `${x.type}:${x.name}:${x.required}`)).toEqual(['select:problem:true', 'file:photo:false', 'text:problem_2:false']);
  });

  it('reads the shared Northfield file into sections, forms and quick links', async () => {
    const file = JSON.parse(readFileSync(new URL('../demo/northfield-university.json', import.meta.url), 'utf8'));
    const content = demoContent(file, now, 'America/Chicago');
    const source = new DemoSource(now, 'America/Chicago', content);
    const services = await source.list(sectionByPath('services')!);
    expect(services.find((s) => s.title === 'Apply')?.fields.department).toBe('admissions');
    expect((await source.quickLinks())[1]).toEqual({ label: 'Request info', url: '/request-information/', icon: 'info' });
    const page = await source.page('request-information');
    expect(page?.fields.form).toBe('request-information-form');
    const form = await source.form('request-information-form');
    expect(form?.fields.map((x) => x.name)).toContain('start_term');
    const r = await source.submitForm('request-information-form', { first_name: 'Ana', last_name: 'Ruiz', email: 'a@b.co', program: 'Nursing', i_am_a: 'Transfer student' });
    expect(r.ok).toBe(true);
    expect((await source.requestStatus(r.ref!))?.label).toBe('Received');
    expect((await source.list(STAT_SECTION)).map((s) => s.fields.value)).toEqual(['14,200', '120', '94%']);
    const calendar = await source.list(sectionByPath('academic-calendar')!);
    expect(calendar[0].title).toBe('Classes begin');
  });
});

describe('demo file visibility', () => {
  it('leaves out members-only and unpublished items, as for a visitor', async () => {
    const file = {
      items: [
        { type: 'uni_document', title: 'Annual report' },
        { type: 'uni_document', title: 'Board packet', fields: { members_only: '1' } },
        { type: 'uni_document', title: 'Draft budget', status: 'draft' },
      ],
    };
    const source = new DemoSource(now, 'UTC', demoContent(file, now, 'UTC'));
    expect((await source.list(sectionByPath('documents')!)).map((d) => d.title)).toEqual(['Annual report']);
  });
});

describe('built-in demo', () => {
  it('has bookings, quick links and a tracked form', async () => {
    const s = new DemoSource(now, 'UTC');
    const pavilion = (await s.list(sectionByPath('facilities')!)).find((f) => f.title.includes('Pavilion'))!;
    expect((await s.availability(pavilion)).length).toBeGreaterThan(0);
    expect((await s.quickLinks()).length).toBeGreaterThan(3);
    const big = new File([new Uint8Array(11 * 1024 * 1024)], 'big.jpg');
    expect((await s.submitForm('2', { type_of_problem: 'Pothole', where_is_it: 'x', email: 'a@b.co' }, { photo: big })).errors.photo).toMatch(/10 MB/);
    expect((await s.requestStatus('1001-DEMO'))?.label).toBe('In progress');
  });

  it('every icon name has a drawing', () => {
    for (const n of ICON_NAMES) expect(ICONS[n]).toMatch(/^M/);
  });
});

describe('university', () => {
  it('finds programs by keyword, level, format and area', async () => {
    const { findPrograms, audienceSlug, audienceBySlug, isOn } = await import('../src/lib/university');
    const d = (title: string, fields: Record<string, string>, terms: string[]): Item => ({ id: title, slug: title, section: 'degrees', title, summary: '', bodyHtml: '', published: '', fields, terms });
    const all = [d('Biology', { level: 'bachelor', format: 'on_campus' }, ['Science & technology']), d('MBA', { level: 'master', format: 'online' }, ['Business'])];
    expect(findPrograms(all, { format: 'online' }).map((i) => i.title)).toEqual(['MBA']);
    expect(findPrograms(all, { area: 'Science & technology' }).map((i) => i.title)).toEqual(['Biology']);
    expect(findPrograms(all, { q: 'bio', level: 'bachelor' }).map((i) => i.title)).toEqual(['Biology']);
    expect(findPrograms(all, {}).length).toBe(2);
    expect(audienceSlug('Parents & families')).toBe('parents-and-families');
    expect(audienceBySlug('military-and-veterans')).toBe('Military & veterans');
    expect(isOn('true') && isOn('1') && !isOn('')).toBe(true);
  });
});
