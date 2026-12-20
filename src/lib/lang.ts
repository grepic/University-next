import { headers } from 'next/headers';
import { siteConfig } from './config';
import { createSource } from './source';
import type { Source } from './types';
import { isLang, languages, localPath, type Lang } from './i18n';

/** The language of the current request, set by src/proxy.ts. */
export async function currentLang(): Promise<Lang> {
  const v = (await headers()).get('x-uni-lang');
  const langs = languages();
  return isLang(v) && langs.includes(v) ? v : langs[0];
}

/** The page's path without the language prefix, set by src/proxy.ts. */
export async function currentPath(): Promise<string> {
  const v = (await headers()).get('x-uni-path') ?? '/';
  return v.startsWith('/') ? v : '/';
}

/** Language and a function that makes links in it. */
export async function i18n(): Promise<{ lang: Lang; lp: (path: string) => string }> {
  const lang = await currentLang();
  return { lang, lp: (path: string) => localPath(lang, path) };
}

/** The content source in the current request's language. */
export async function localSource(): Promise<Source> {
  return createSource(siteConfig(), await currentLang());
}
