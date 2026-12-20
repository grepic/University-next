import { siteConfig } from '@/lib/config';
import { siteUrl } from '@/lib/seo';
import { createSource } from '@/lib/source';

export const revalidate = 3600;

const one = (s: string) => s.replace(/<[^>]+>/g, '').replace(/[[\]]/g, (c) => (c === '[' ? '(' : ')')).replace(/\s+/g, ' ').trim();

/** /llms.txt: a plain map of the site for AI assistants and chatbots (llmstxt.org). */
export async function GET(): Promise<Response> {
  const config = siteConfig();
  const base = siteUrl();
  const source = createSource(config);
  let out = `# ${one(config.name)}\n\n> ${one(config.tagline)}\n\nOfficial website: ${base}/\n\n## Sections\n\n`;
  for (const s of config.sections) out += `- [${s.label}](${base}/${s.path}): ${one(s.intro)}\n`;
  for (const path of ['services', 'departments', 'faq', 'degrees', 'facilities', 'news']) {
    const section = config.sections.find((s) => s.path === path);
    if (!section) continue;
    const items = await source.list(section, { limit: path === 'news' ? 10 : 40, upcoming: false }).catch(() => []);
    if (!items.length) continue;
    out += `\n## ${section.label}\n\n`;
    for (const i of items) out += `- [${one(i.title)}](${base}/${section.path}/${encodeURIComponent(i.slug)})${i.summary ? `: ${one(i.summary).slice(0, 200)}` : ''}\n`;
  }
  return new Response(out, { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'X-Robots-Tag': 'noindex' } });
}
