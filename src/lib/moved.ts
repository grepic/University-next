import { permanentRedirect, redirect } from 'next/navigation';
import { createSource } from './source';

/**
 * Before a 404, asks the CMS whether the address belongs to the old website
 * (uni-redirects / uni_redirects) and sends the visitor to the new page.
 */
export async function followRedirect(path: string): Promise<void> {
  const found = await createSource().redirect(path);
  if (!found) return;
  if (found.code === 302 || found.code === 307) redirect(found.target);
  permanentRedirect(found.target);
}
