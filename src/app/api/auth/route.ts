import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import crypto from 'crypto';
import { hashPassword, verifyPassword, checkRateLimit, createToken, verifyToken } from '@/lib/auth';

// Legacy hashes for backward compatibility
function legacyHashPassword(password: string): string {
  return crypto.createHash('sha256').update(password + 'exam-forge-salt').digest('hex');
}

function legacyHashPasswordNoSalt(password: string): string {
  return crypto.createHash('sha256').update(password).digest('hex');
}

function checkLegacyHash(password: string, storedHash: string): boolean {
  if (storedHash === legacyHashPassword(password)) return true;
  if (storedHash === legacyHashPasswordNoSalt(password)) return true;
  return false;
}

const DEFAULT_ADMIN = {
  username: 'admin',
  password: 'admin123',
  displayName: 'مدير النظام',
  role: 'admin',
};

async function ensureDefaultAdmin() {
  try {
    const existing = await db.user.findUnique({ where: { username: DEFAULT_ADMIN.username } });
    if (!existing) {
      await db.user.create({
        data: {
          username: DEFAULT_ADMIN.username,
          password: await hashPassword(DEFAULT_ADMIN.password),
          displayName: DEFAULT_ADMIN.displayName,
          role: DEFAULT_ADMIN.role,
        },
      });
    } else if (existing.password.length === 64) {
      // Migrate old SHA256 hash (salted or unsalted) to bcrypt
      if (checkLegacyHash(DEFAULT_ADMIN.password, existing.password)) {
        await db.user.update({
          where: { id: existing.id },
          data: { password: await hashPassword(DEFAULT_ADMIN.password) },
        });
      }
    }
  } catch (e) {
    console.error('Failed to ensure default admin:', e);
  }
}

export async function POST(request: NextRequest) {
  try {
    await ensureDefaultAdmin();
    const body = await request.json();
    const { username, password } = body;

    if (!username || !password) {
      return NextResponse.json({ error: 'اسم المستخدم وكلمة المرور مطلوبان' }, { status: 400 });
    }

    // Rate limiting
    if (!checkRateLimit(username)) {
      return NextResponse.json({ error: 'تم تجاوز عدد المحاولات. حاول بعد 15 دقيقة.' }, { status: 429 });
    }

    const user = await db.user.findUnique({ where: { username } });
    if (!user || !user.isActive) {
      return NextResponse.json({ error: 'اسم المستخدم أو كلمة المرور غير صحيحة' }, { status: 401 });
    }

    // Check password (bcrypt first, then legacy SHA256)
    let passwordValid = false;
    if (user.password.length !== 64) {
      passwordValid = await verifyPassword(password, user.password);
    } else {
      passwordValid = checkLegacyHash(password, user.password);
    }

    if (!passwordValid) {
      return NextResponse.json({ error: 'اسم المستخدم أو كلمة المرور غير صحيحة' }, { status: 401 });
    }

    // Migrate old hash to bcrypt
    if (user.password.length === 64) {
      await db.user.update({
        where: { id: user.id },
        data: { password: await hashPassword(password) },
      });
    }

    const userData = { id: user.id, username: user.username, displayName: user.displayName, role: user.role };
    const response = NextResponse.json({ success: true, user: userData });

    const token = await createToken({ userId: user.id, username: user.username, displayName: user.displayName, role: user.role });
    response.cookies.set('auth_token', token, {
      httpOnly: true, secure: false, sameSite: 'lax', maxAge: 60 * 60 * 24 * 7, path: '/',
    });
    response.cookies.set('user_role', user.role, { httpOnly: false, secure: false, sameSite: 'lax', maxAge: 60 * 60 * 24 * 7, path: '/' });
    response.cookies.set('user_name', encodeURIComponent(user.displayName), { httpOnly: false, secure: false, sameSite: 'lax', maxAge: 60 * 60 * 24 * 7, path: '/' });
    response.cookies.set('exam-forge-auth', '1', { httpOnly: false, secure: false, sameSite: 'lax', maxAge: 60 * 60 * 24 * 7, path: '/' });

    return response;
  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء تسجيل الدخول' }, { status: 500 });
  }
}

export async function DELETE() {
  const response = NextResponse.json({ success: true });
  for (const name of ['auth_token', 'user_role', 'user_name', 'exam-forge-auth']) {
    response.cookies.set(name, '', { httpOnly: name === 'auth_token', secure: false, sameSite: 'lax', maxAge: 0, path: '/' });
  }
  return response;
}

export async function GET(request: NextRequest) {
  const cookieHeader = request.headers.get('cookie');
  const match = cookieHeader?.match(/auth_token=([^;]+)/);
  if (!match) return NextResponse.json({ authenticated: false }, { status: 401 });

  const payload = await verifyToken(match[1]);
  if (!payload) return NextResponse.json({ authenticated: false }, { status: 401 });

  return NextResponse.json({ authenticated: true, user: payload });
}

export async function getUserFromRequest(request: NextRequest): Promise<{ userId: string; username: string; role: string; displayName: string; } | null> {
  try {
    const cookieHeader = request.headers.get('cookie') || '';
    const match = cookieHeader.match(/auth_token=([^;]+)/);
    if (!match) return null;
    const payload = await verifyToken(match[1]);
    if (!payload) return null;
    return { userId: payload.userId, username: payload.username, role: payload.role, displayName: payload.displayName };
  } catch { return null; }
}

export { ensureDefaultAdmin, hashPassword };
