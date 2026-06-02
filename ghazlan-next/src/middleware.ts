import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { verifyToken } from '@/core/jwt';

const protectedRoutes: Record<string, string[]> = {
  '/admin/subscribers': ['admin', 'employee'],
  '/admin/expiring': ['admin', 'employee'],
  '/admin/bills': ['admin', 'employee'],
  '/admin/plans': ['admin', 'employee'],
  '/admin/tickets': ['admin', 'employee'],
  '/admin/chat': ['admin', 'employee'],
  '/admin/broadcast': ['admin', 'employee'],
  '/admin/mikrotik': ['admin', 'employee'],
  '/admin': ['admin'],
  '/employee': ['admin', 'employee'],
  '/agent': ['admin', 'agent'],
  '/subscriber': ['admin', 'subscriber'],
};

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Allow login, PWA resources, and default static configurations
  if (
    pathname === '/login' ||
    pathname === '/' ||
    pathname.startsWith('/_next') ||
    pathname.startsWith('/favicon') ||
    pathname === '/manifest.webmanifest' ||
    pathname === '/sw.js' ||
    pathname === '/icon-192.png' ||
    pathname === '/icon-512.png'
  ) {
    if (pathname === '/login') {
      const token = request.cookies.get('token')?.value;
      if (token) {
        const decoded = await verifyToken(token);
        if (decoded) {
          const redirectMap: Record<string, string> = {
            admin: '/admin',
            employee: '/employee',
            agent: '/agent',
            subscriber: '/subscriber',
          };
          const dest = redirectMap[decoded.role] || '/admin';
          return NextResponse.redirect(new URL(dest, request.url));
        }
      }
    }
    return NextResponse.next();
  }

  // Cron endpoints require CRON_SECRET header or query param
  if (pathname.startsWith('/api/cron')) {
    const cronSecret = process.env.CRON_SECRET;
    if (!cronSecret) {
      return NextResponse.json({ error: 'Cron endpoints disabled' }, { status: 503 });
    }
    const headerSecret = request.headers.get('x-cron-secret');
    const urlSecret = request.nextUrl.searchParams.get('secret');
    if (headerSecret !== cronSecret && urlSecret !== cronSecret) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    return NextResponse.next();
  }

  // Allow public API routes
  if (
    pathname.startsWith('/api/auth/login') ||
    pathname.startsWith('/api/auth/logout') ||
    pathname.startsWith('/api/landing-settings')
  ) {
    return NextResponse.next();
  }

  // All other routes require a valid token
  const token = request.cookies.get('token')?.value;
  if (!token) {
    if (pathname.startsWith('/api/')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    return NextResponse.redirect(new URL('/login', request.url));
  }

  // Verify JWT signature (not just decode)
  const decoded = await verifyToken(token);
  if (!decoded) {
    if (pathname.startsWith('/api/')) {
      const response = NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      response.cookies.delete('token');
      return response;
    }
    const response = NextResponse.redirect(new URL('/login', request.url));
    response.cookies.delete('token');
    return response;
  }

  // Check role-based access
  const matchingRoute = Object.keys(protectedRoutes).find(route => pathname.startsWith(route));
  if (matchingRoute) {
    const allowedRoles = protectedRoutes[matchingRoute];
    if (!allowedRoles.includes(decoded.role)) {
      if (pathname.startsWith('/api/')) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
      }
      return NextResponse.redirect(new URL('/login', request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|uploads).*)'],
};
