import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { THEMES } from '../src/lib/config';

const css = readFileSync(new URL('../src/app/themes.css', import.meta.url), 'utf8');

function vars(theme: string): Record<string, string> {
  const block = css.match(new RegExp(`\\[data-theme="${theme}"\\]\\s*\\{([^}]*)\\}`));
  if (!block) throw new Error(`no block for ${theme}`);
  const out: Record<string, string> = {};
  for (const m of block[1].matchAll(/--([\w-]+):\s*([^;]+);/g)) out[m[1]] = m[2].trim();
  return out;
}

function luminance(hex: string): number {
  const h = hex.replace('#', '');
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

/** First hex colour in a value (gradients are checked by their darkest stop). */
function hexes(v: string): string[] {
  return v.match(/#[0-9a-fA-F]{6}/g) ?? [];
}

const PAIRS: Array<[string, string]> = [
  ['fg', 'bg'], ['heading', 'bg'], ['muted', 'bg'], ['link', 'bg'], ['fg', 'surface'], ['muted', 'surface-alt'],
  ['accent-fg', 'accent'], ['accent-fg', 'accent-hover'], ['header-fg', 'header-bg'], ['hero-fg', 'hero-bg'],
  ['task-fg', 'task-bg'], ['task-fg', 'task-hover-bg'], ['tag-fg', 'tag-bg'], ['footer-fg', 'footer-bg'],
  // Card and band text in the modern skin (k-*).
  ['heading', 'surface'], ['link', 'surface'], ['muted', 'surface'], ['heading', 'surface-alt'], ['fg', 'surface-alt'], ['link', 'surface-alt'],
  ['alert-emergency-fg', 'alert-emergency-bg'], ['alert-warning-fg', 'alert-warning-bg'], ['alert-info-fg', 'alert-info-bg'],
];

describe.each(THEMES)('theme %s', (theme) => {
  const v = vars(theme);
  it.each(PAIRS)('%s on %s meets WCAG AA (4.5:1)', (fg, bg) => {
    const f = hexes(v[fg])[0];
    expect(f, `--${fg}`).toBeTruthy();
    const backgrounds = hexes(v[bg]);
    expect(backgrounds.length, `--${bg}`).toBeGreaterThan(0);
    // For a gradient, every stop must pass: text can sit over any of them.
    const stops = backgrounds;
    for (const b of stops) expect(contrast(f, b)).toBeGreaterThanOrEqual(4.5);
  });
});
