function x(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export interface RssFeed {
  title: string;
  link: string;
  description: string;
  items: Array<{ title: string; link: string; description: string; published: string; guid: string }>;
}

/** An RSS 2.0 document. */
export function rss(feed: RssFeed): string {
  const date = (v: string) => {
    const d = new Date(v);
    return Number.isNaN(d.getTime()) ? '' : `<pubDate>${d.toUTCString()}</pubDate>`;
  };
  const items = feed.items.map((i) => `<item><title>${x(i.title)}</title><link>${x(i.link)}</link><guid isPermaLink="false">${x(i.guid)}</guid>${date(i.published)}<description>${x(i.description)}</description></item>`).join('');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>${x(feed.title)}</title><link>${x(feed.link)}</link><description>${x(feed.description)}</description>${items}</channel></rss>\n`;
}
