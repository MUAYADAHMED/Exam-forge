import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { verifyToken, checkPermission } from '@/lib/auth';

/**
 * Check authentication and authorization for API routes.
 * Call this at the beginning of every API handler.
 * Returns null if authenticated and authorized, or a NextResponse error if not.
 */
export async function authenticateRequest(
  request: NextRequest
): Promise<{ user: { userId: string; username: string; displayName: string; role: string } } | NextResponse> {
  // Get token from cookie
  const cookieHeader = request.headers.get('cookie');
  if (!cookieHeader) {
    return NextResponse.json(
      { error: 'يجب تسجيل الدخول أولاً', code: 'UNAUTHENTICATED' },
      { status: 401 }
    );
  }

  const match = cookieHeader.match(/auth_token=([^;]+)/);
  if (!match) {
    return NextResponse.json(
      { error: 'يجب تسجيل الدخول أولاً', code: 'UNAUTHENTICATED' },
      { status: 401 }
    );
  }

  const payload = await verifyToken(match[1]);
  if (!payload) {
    return NextResponse.json(
      { error: 'انتهت صلاحية الجلسة - يرجى تسجيل الدخول مرة أخرى', code: 'TOKEN_EXPIRED' },
      { status: 401 }
    );
  }

  // Check role-based permissions
  const pathname = new URL(request.url).pathname;
  const hasPermission = checkPermission(pathname, request.method, payload.role);

  if (!hasPermission) {
    return NextResponse.json(
      { error: 'ليس لديك صلاحية الوصول إلى هذا المورد', code: 'FORBIDDEN' },
      { status: 403 }
    );
  }

  return { user: payload };
}

/**
 * Parse JSON body safely - returns parsed body or error response
 */
export async function safeParseBody(request: Request): Promise<{ body: any } | NextResponse> {
  try {
    const body = await request.json();
    return { body };
  } catch {
    return NextResponse.json(
      { error: 'تنسيق JSON غير صالح' },
      { status: 400 }
    );
  }
}
