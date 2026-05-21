import { NextResponse } from 'next/server';
import { authenticateRequest } from '@/lib/api-auth';
import type { NextRequest } from 'next/server';

// GET /api/auth/me - Get current authenticated user info
export async function GET(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  const { user } = auth;

  return NextResponse.json({
    userId: user.userId,
    username: user.username,
    displayName: user.displayName,
    role: user.role,
  });
}
