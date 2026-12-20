import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { breadcrumbLd, clip, shareImage } from '../src/lib/seo';
import { SHARE_COLORS } from '../src/lib/shareColors';
import { THEMES } from '../src/lib/config';

describe('automatic SEO', () => {
  it('cuts descriptions at a word', () => {
    const d = clip('word '.repeat(60));
    expect(d.length).toBeLessThanOrEqual(155);
    expect(d.endsWith('…')).toBe(true);
    expect(clip('  Short   text. ')).toBe('Short text.');
  });
  it('builds the share image address', () => {
    const u = shareImage('Budget hearing', 'Meeting');
    expect(u).toContain('/og?title=Budget+hearing&label=Meeting');
  });
  it('lists breadcrumbs in order', () => {
    const b = breadcrumbLd([['Home', 'https://x.test/'], ['News', 'https://x.test/news']]) as { itemListElement: Array<{ position: number }> };
    expect(b.itemListElement.map((i) => i.position)).toEqual([1, 2]);
  });
  it('has share colours for every design, matching themes.css', () => {
    const css = readFileSync(new URL('../src/app/themes.css', import.meta.url), 'utf8');
    for (const theme of THEMES) {
      const block = css.match(new RegExp(`\\[data-theme="${theme}"\\]\\s*\\{([^}]*)\\}`))?.[1] ?? '';
      expect(SHARE_COLORS[theme]).toEqual([block.match(/--header-bg:\s*(#[0-9a-fA-F]{6})/)?.[1], block.match(/--header-fg:\s*(#[0-9a-fA-F]{6})/)?.[1]]);
    }
  });
});
