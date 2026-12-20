'use server';

import { createSource } from '@/lib/source';
import type { FormFiles } from '@/lib/types';

export interface SignupState { status: 'idle' | 'sent' | 'error'; error: string }

/** Email updates sign-up: the CMS stores it and sends the confirmation email (double opt-in). */
export async function subscribe(_prev: SignupState, form: FormData): Promise<SignupState> {
  const email = String(form.get('email') ?? '').trim().slice(0, 190);
  if (String(form.get('website') ?? '') !== '') return { status: 'sent', error: '' };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { status: 'error', error: 'email' };
  if (form.get('consent') !== '1') return { status: 'error', error: 'consent' };
  const lists = form.getAll('lists').map(String).filter((l) => /^[a-z0-9_-]{1,40}$/.test(l));
  const result = await createSource().subscribe(email, lists.length ? lists : ['news']);
  if (result.ok) return { status: 'sent', error: '' };
  return { status: 'error', error: Object.keys(result.errors)[0] ?? 'failed' };
}

export interface CmsFormState { status: 'idle' | 'sent' | 'error'; errors: Record<string, string>; message: string; values: Record<string, string>; ref?: string }

/** A CMS form placed on a facility, program or board page. The CMS validates, stores, routes and emails it. */
export async function sendCmsForm(_prev: CmsFormState, form: FormData): Promise<CmsFormState> {
  const id = String(form.get('_form') ?? '');
  const values: Record<string, string> = {};
  const files: FormFiles = {};
  for (const [key, value] of form.entries()) {
    if (key.startsWith('_') || key.startsWith('$') || key === 'website' || !/^[a-z0-9_]{1,64}$/.test(key)) continue;
    if (typeof value !== 'string') {
      // An empty file input still sends a nameless, empty file.
      if (value.size > 0 && value.name) files[key] = value;
      continue;
    }
    values[key] = values[key] ? `${values[key]}, ${value.slice(0, 5000)}` : value.slice(0, 5000);
  }
  if (String(form.get('website') ?? '') !== '') return { status: 'sent', errors: {}, message: '', values: {} };
  if (!/^[a-z0-9-]{1,100}$/.test(id)) return { status: 'error', errors: { form: 'failed' }, message: '', values };
  const big = Object.entries(files).find(([, f]) => f.size > 10485760);
  if (big) return { status: 'error', errors: { [big[0]]: 'fileTooBig' }, message: '', values };
  const context = String(form.get('_context') ?? '');
  const result = await createSource().submitForm(id, values, files, /^[a-z0-9-]{1,100}$/.test(context) ? context : '');
  if (result.ok) return { status: 'sent', errors: {}, message: result.message ?? '', values: {}, ref: result.ref };
  return { status: 'error', errors: result.errors, message: '', values };
}
