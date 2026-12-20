import { notFound } from 'next/navigation';
import { followRedirect } from '@/lib/moved';

/** Deep addresses from the old website: follow a redirect if the CMS has one. */
export default async function OldAddress({ params }: { params: Promise<{ section: string; slug: string; rest: string[] }> }) {
  const { section, slug, rest } = await params;
  await followRedirect(`/${[section, slug, ...rest].join('/')}`);
  notFound();
}
