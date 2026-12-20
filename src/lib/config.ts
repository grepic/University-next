import { SECTIONS } from './sections';
import type { Section } from './types';

export const THEMES = ['civic-clear', 'destination', 'institutional', 'business-hub'] as const;
export type Theme = (typeof THEMES)[number];

export const THEME_LABELS: Record<Theme, string> = {
  'civic-clear': 'Admissions First',
  destination: 'Campus Life',
  institutional: 'Academic Editorial',
  'business-hub': 'Research & Impact',
};

export const THEME_NOTES: Record<Theme, string> = {
  'civic-clear': 'Recruitment-first: big search, Apply / Request info / Visit up front, program finder, strong contrast.',
  destination: 'Campus life and visits: warm colours, rounded cards, events and stories up front.',
  institutional: 'University, college or law school: serif headings, editorial layout, quiet palette.',
  'business-hub': 'Research centers and institutes: dark header, figures, centers and news first.',
};

export function isTheme(value: string | undefined): value is Theme {
  return !!value && (THEMES as readonly string[]).includes(value);
}

export interface SiteConfig {
  source: 'demo' | 'wordpress' | 'drupal';
  cmsUrl: string;
  theme: Theme;
  name: string;
  tagline: string;
  revalidate: number;
  sections: Section[];
  /** Email updates sign-up in the footer (uni_newsletter / uni-newsletter in the CMS). */
  newsletter: boolean;
  /** Home page slides (uni_slides / uni-slides). */
  slides: boolean;
  /** Slides move on their own, with a Pause button; off for visitors who ask for reduced motion. */
  slidesAutoplay: boolean;
  /** Social media profile links for the footer (https only). */
  social: string;
  /** Language codes for the "Translate" button (Google Translate loads only when pressed). */
  translate: string;
  /** GA4 measurement ID; loaded only after the visitor accepts analytics cookies. */
  gaId: string;
}

export function siteConfig(env: Record<string, string | undefined> = process.env): SiteConfig {
  const source = env.UNI_SOURCE === 'wordpress' || env.UNI_SOURCE === 'drupal' ? env.UNI_SOURCE : 'demo';
  const wanted = (env.UNI_SECTIONS ?? '').split(',').map((s) => s.trim()).filter(Boolean);
  return {
    source,
    cmsUrl: (env.UNI_CMS_URL ?? '').replace(/\/+$/, ''),
    theme: isTheme(env.UNI_THEME) ? env.UNI_THEME : 'institutional',
    name: env.UNI_SITE_NAME || 'Northfield University',
    tagline: env.UNI_SITE_TAGLINE || 'Learn, discover, serve',
    revalidate: Number(env.UNI_REVALIDATE) > 0 ? Number(env.UNI_REVALIDATE) : 300,
    sections: wanted.length ? SECTIONS.filter((s) => wanted.includes(s.path)) : SECTIONS,
    newsletter: env.UNI_NEWSLETTER ? env.UNI_NEWSLETTER === '1' : source === 'demo',
    slides: env.UNI_SLIDES ? env.UNI_SLIDES === '1' : true,
    slidesAutoplay: env.UNI_SLIDES_AUTOPLAY === '1',
    social: env.UNI_SOCIAL ?? (source === 'demo' ? 'https://www.facebook.com/,https://www.instagram.com/,https://nextdoor.com/' : ''),
    translate: (env.UNI_TRANSLATE ?? '').replace(/[^A-Za-z,-]/g, ''),
    gaId: /^G-[A-Z0-9]{4,16}$/.test(env.UNI_GA_ID ?? '') ? String(env.UNI_GA_ID) : '',
  };
}
