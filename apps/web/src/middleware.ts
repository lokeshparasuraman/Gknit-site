import { NextResponse, type NextRequest } from 'next/server';

const SESSION_COOKIE_NAME = 'gknit_session';

/**
 * Security gate: blocks direct unauthenticated URL access to `/admin` and `/admin/*`.
 * Employees must sign in through `/employee-login` first (and RBAC is strictly enforced
 * again inside AdminWorkspace and on every `/api/v1/admin/*` API endpoint).
 */
export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname === '/admin' || pathname.startsWith('/admin/')) {
    const session = request.cookies.get(SESSION_COOKIE_NAME)?.value;
    if (!session) {
      return NextResponse.redirect(new URL('/', request.url));
    }
  }
  return NextResponse.next();
}

export const config = {
  matcher: ['/admin', '/admin/:path*'],
};
