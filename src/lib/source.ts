import { readFileSync } from 'node:fs';
import { siteConfig, type SiteConfig } from './config';
import { demoContent, type DemoFile } from './demofile';
import northfield from '../../demo/northfield-university.json';
import { DemoSource } from './sources/demo';
import { DrupalSource } from './sources/drupal';
import { WordPressSource } from './sources/wordpress';
import { languages } from './i18n';
import type { Source } from './types';

export const TIME_ZONE = process.env.UNI_TIMEZONE || 'America/Chicago';

let cachedFile: { path: string; data: DemoFile } | null = null;

/** The demo file named by UNI_DEMO_FILE (same JSON as `wp uni demo` / `drush uni:demo`), read once. */
export function demoFile(path = process.env.UNI_DEMO_FILE ?? ''): DemoFile | null {
  if (!path) return null;
  if (cachedFile?.path === path) return cachedFile.data;
  try {
    cachedFile = { path, data: JSON.parse(readFileSync(path, 'utf8')) as DemoFile };
    return cachedFile.data;
  } catch {
    return null;
  }
}

/** A content source; with lang, content comes in that language where the CMS has it. */
export function createSource(config: SiteConfig = siteConfig(), lang?: string): Source {
  const options = { baseUrl: config.cmsUrl, revalidate: config.revalidate, timeZone: TIME_ZONE, lang, defaultLang: languages()[0] };
  if (config.source === 'wordpress') return new WordPressSource(options);
  if (config.source === 'drupal') return new DrupalSource(options);
  // Without UNI_DEMO_FILE the demo shows the bundled fictional university.
  const file = demoFile() ?? (process.env.UNI_DEMO_BUILTIN === '1' ? null : (northfield as unknown as DemoFile));
  const now = new Date();
  return new DemoSource(now, TIME_ZONE, file ? demoContent(file, now, TIME_ZONE) : undefined);
}
