import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { verifyToken, checkPermission } from '@/lib/auth';

// Public routes that don't require authentication
const PUBLIC_PATHS = [
  '/login',
  '/',
  '/api/auth',
];

// Static file patterns
const STATIC_PATTERNS = [
  '/_next',
  '/favicon',
  '/logo',
  '/manifest',
  '/fonts',
  '/uploads',
  '/public',
  '/robots.txt',
  '/upload',
];

function isPublicPath(pathname: string): boolean {
  return PUBLIC_PATHS.some(p => pathname === p || pathname.startsWith(p + '/'));
}

function isStaticFile(pathname: string): boolean {
  return STATIC_PATTERNS.some(p => pathname.startsWith(p));
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Allow static files
  if (isStaticFile(pathname)) {
    return NextResponse.next();
  }

  // Allow public routes
  if (isPublicPath(pathname)) {
    // If already authenticated and going to login, redirect to dashboard
    if (pathname === '/login') {
      const authToken = request.cookies.get('auth_token')?.value;
      const authMarker = request.cookies.get('exam-forge-auth')?.value;
      if (authToken || authMarker === '1') {
        return NextResponse.redirect(new URL('/dashboard', request.url));
      }
    }
    return NextResponse.next();
  }

  // Check authentication for all other routes
  const authToken = request.cookies.get('auth_token')?.value;
  const authMarker = request.cookies.get('exam-forge-auth')?.value;

  if (!authToken && authMarker !== '1') {
    // For API routes, return 401 JSON instead of redirect
    if (pathname.startsWith('/api/')) {
      return NextResponse.json(
        { error: 'غير مصرح - يجب تسجيل الدخول أولاً', code: 'UNAUTHENTICATED' },
        { status: 401 }
      );
    }
    // For page routes, redirect to login
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('redirect', pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Verify token for API routes (extra security)
  if (pathname.startsWith('/api/') && authToken) {
    try {
      const payload = await verifyToken(authToken);
      if (!payload) {
        return NextResponse.json(
          { error: 'انتهت صلاحية الجلسة - يرجى تسجيل الدخول مرة أخرى', code: 'TOKEN_EXPIRED' },
          { status: 401 }
        );
      }

      // Check role-based permissions for API routes
      const method = request.method;
      const hasPermission = checkPermission(pathname, method, payload.role);

      if (!hasPermission) {
        return NextResponse.json(
          { error: 'ليس لديك صلاحية الوصول إلى هذا المورد', code: 'FORBIDDEN' },
          { status: 403 }
        );
      }

      // Clone request and add user info to headers for downstream use
      const requestHeaders = new Headers(request.headers);
      requestHeaders.set('x-user-id', payload.userId);
      requestHeaders.set('x-user-username', payload.username);
      requestHeaders.set('x-user-role', payload.role);
      requestHeaders.set('x-user-display-name', payload.displayName);

      return NextResponse.next({
        request: { headers: requestHeaders }
      });
    } catch {
      return NextResponse.json(
        { error: 'رمز المصادقة غير صالح', code: 'INVALID_TOKEN' },
        { status: 401 }
      );
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    // Match all routes except static files and Next.js internals
    '/((?!_next/static|_next/image|favicon.ico).*)',
  ],
};
