import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const PROMOTER_COOKIE_NAME = 'boho_promoter_ref';
const PROMOTER_COOKIE_MAX_AGE = 60 * 60 * 24 * 30; // 30 days

function normalizeCode(raw: string | null | undefined): string {
  return String(raw || '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function middleware(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;

  // Evitar procesar archivos estáticos, imágenes, fuentes, favicon, y rutas de API
  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/images') ||
    pathname.startsWith('/fonts') ||
    pathname.startsWith('/api') ||
    pathname.includes('.')
  ) {
    return NextResponse.next();
  }

  // Soporte para links cortos tipo /p/santiago, /es/p/santiago, /promotor/santiago
  const shortLinkMatch = pathname.match(/^\/(?:(es|en)\/)?(?:p|promotor)\/([^/]+)\/?$/i);
  if (shortLinkMatch) {
    const localePrefix = shortLinkMatch[1]?.toLowerCase() === 'en' ? '/en' : '/es';
    const shortCode = normalizeCode(shortLinkMatch[2]);
    const targetUrl = new URL(localePrefix, request.url);
    if (shortCode) {
      targetUrl.searchParams.set('ref', shortCode);
    }
    const redirectResponse = NextResponse.redirect(targetUrl);
    if (shortCode) {
      redirectResponse.cookies.set(PROMOTER_COOKIE_NAME, shortCode, {
        path: '/',
        maxAge: PROMOTER_COOKIE_MAX_AGE,
        sameSite: 'lax',
        httpOnly: false,
      });
    }
    return redirectResponse;
  }

  // Captura Last-Touch desde parámetros de URL (?ref=santiago, ?promotor=santiago, ?p=santiago)
  const rawPromoterParam =
    searchParams.get('ref') ||
    searchParams.get('promotor') ||
    searchParams.get('promoter') ||
    searchParams.get('p');
  const promoterCode = normalizeCode(rawPromoterParam);

  // Verificar si la URL ya cuenta con un prefijo de locale válido (/en o /es)
  const hasLocale =
    pathname.startsWith('/en/') ||
    pathname === '/en' ||
    pathname.startsWith('/es/') ||
    pathname === '/es';

  let response: NextResponse;
  if (hasLocale) {
    response = NextResponse.next();
  } else {
    // Si no empieza con locale, asumimos español (es) por defecto.
    // Reescribimos internamente la ruta agregando /es al inicio y conservando query params (?ref=...)
    const newUrl = new URL(`/es${pathname}${request.nextUrl.search}`, request.url);
    response = NextResponse.rewrite(newUrl);
  }

  if (promoterCode) {
    response.cookies.set(PROMOTER_COOKIE_NAME, promoterCode, {
      path: '/',
      maxAge: PROMOTER_COOKIE_MAX_AGE,
      sameSite: 'lax',
      httpOnly: false,
    });
  }

  return response;
}

export const config = {
  matcher: [
    // Ejecutar en todas las páginas excepto archivos estáticos, etc.
    '/((?!api|_next/static|_next/image|images|favicon.ico).*)',
  ],
};
