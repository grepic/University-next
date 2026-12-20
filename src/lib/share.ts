/** Plain share links (no scripts from social networks), same list as uni-social / uni_social. */
export function shareLinks(url: string, title: string): Array<{ name: string; url: string }> {
  const u = encodeURIComponent(url);
  const t = encodeURIComponent(title);
  return [
    { name: 'Email', url: `mailto:?subject=${t}&body=${u}` },
    { name: 'Facebook', url: `https://www.facebook.com/sharer/sharer.php?u=${u}` },
    { name: 'X', url: `https://x.com/intent/post?url=${u}&text=${t}` },
    { name: 'LinkedIn', url: `https://www.linkedin.com/sharing/share-offsite/?url=${u}` },
    { name: 'Nextdoor', url: `https://nextdoor.com/sharekit/?source=${u}&body=${t}` },
  ];
}

const NAMES: Record<string, string> = {
  'facebook.com': 'Facebook', 'instagram.com': 'Instagram', 'x.com': 'X', 'twitter.com': 'X', 'youtube.com': 'YouTube',
  'linkedin.com': 'LinkedIn', 'nextdoor.com': 'Nextdoor', 'tiktok.com': 'TikTok', 'threads.net': 'Threads', 'bsky.app': 'Bluesky',
};

/** Social profiles from UNI_SOCIAL ("https://facebook.com/city,https://instagram.com/city"); https only. */
export function socialProfiles(text: string): Array<{ name: string; url: string }> {
  return text.split(/[\s,]+/).filter((l) => /^https:\/\//i.test(l)).map((url) => {
    let host = '';
    try { host = new URL(url).hostname.toLowerCase().replace(/^(www\.|m\.)/, ''); } catch { return null; }
    return { name: NAMES[host] ?? host, url };
  }).filter((x): x is { name: string; url: string } => x !== null);
}

/** Percent of a fundraising goal, 0–100. */
export function progress(goal: number, raised: number): number {
  return goal > 0 ? Math.min(100, Math.max(0, Math.round((raised / goal) * 100))) : 0;
}

/** OpenStreetMap embed for one point; null when the point is not valid. */
export function mapEmbed(lat: string, lng: string): { embed: string; link: string } | null {
  const la = Number(lat);
  const lo = Number(lng);
  if (!lat || !lng || !Number.isFinite(la) || !Number.isFinite(lo) || Math.abs(la) > 90 || Math.abs(lo) > 180) return null;
  const d = 0.005;
  const bbox = [lo - d, la - d, lo + d, la + d].map((n) => n.toFixed(5)).join(',');
  return {
    embed: `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${la},${lo}`,
    link: `https://www.openstreetmap.org/?mlat=${la}&mlon=${lo}#map=17/${la}/${lo}`,
  };
}
