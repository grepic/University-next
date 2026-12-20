import { NextResponse, type NextRequest } from 'next/server';
import { languages, stripLang } from '@/lib/i18n';

/**
 * Serves /es/… from the same pages. The language goes to the page
 * in a request header that is always overwritten here, so visitors cannot set it.
 */
export function proxy(request: NextRequest) {
  const { lang, path, redirect } = stripLang(request.nextUrl.pathname, languages());
  const url = request.nextUrl.clone();
  if (redirect) {
    url.pathname = path;
    return NextResponse.redirect(url, 308);
  }
  const headers = new Headers(request.headers);
  headers.set('x-uni-lang', lang);
  headers.set('x-uni-path', path);
  if (path !== request.nextUrl.pathname) {
    url.pathname = path;
    return NextResponse.rewrite(url, { request: { headers } });
  }
  return NextResponse.next({ request: { headers } });
}

export const config = {
  matcher: ['/((?!_next/|favicon\\.ico|robots\\.txt|sitemap\\.xml|.*\\.[a-z0-9]+$).*)'],
};
