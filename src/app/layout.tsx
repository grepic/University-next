import type { Metadata } from 'next';
import { siteConfig } from '@/lib/config';
import { currentLang } from '@/lib/lang';
import { siteUrl } from '@/lib/seo';
import './globals.css';
import './themes.css';
import './skin.css';

const config = siteConfig();

export const metadata: Metadata = {
  title: { default: config.name, template: `%s | ${config.name}` },
  description: config.tagline,
  ...(siteUrl() ? { metadataBase: new URL(siteUrl()) } : {}),
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang={await currentLang()}>
      <body>{children}</body>
    </html>
  );
}
