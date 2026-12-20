import { Frame } from '@/components/Frame';
import { siteConfig } from '@/lib/config';

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  const config = siteConfig();
  return <Frame theme={config.theme} name={config.name} sections={config.sections}>{children}</Frame>;
}
