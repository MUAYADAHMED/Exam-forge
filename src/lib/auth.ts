import bcrypt from 'bcryptjs';
import { SignJWT, jwtVerify } from 'jose';
import { NextRequest } from 'next/server';

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || 'exam-forge-jwt-secret-key-2024-secure'
);

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export interface JWTPayload {
  userId: string;
  username: string;
  displayName: string;
  role: string;
}

export async function createToken(payload: JWTPayload): Promise<string> {
  return new SignJWT(payload as unknown as Record<string, unknown>)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(JWT_SECRET);
}

export async function verifyToken(token: string): Promise<JWTPayload | null> {
  try {
    const { payload } = await jwtVerify(token, JWT_SECRET);
    return payload as unknown as JWTPayload;
  } catch {
    return null;
  }
}

export async function getUserFromCookie(cookieHeader: string | null): Promise<JWTPayload | null> {
  if (!cookieHeader) return null;
  const match = cookieHeader.match(/auth_token=([^;]+)/);
  if (!match) return null;
  return verifyToken(match[1]);
}

export async function getUserFromRequest(request: NextRequest): Promise<JWTPayload | null> {
  return getUserFromCookie(request.headers.get('cookie'));
}

// Role-based access control
export type UserRole = 'admin' | 'teacher' | 'parent' | 'student';

interface RoutePermission {
  roles: UserRole[];
  methods?: string[]; // If empty, all methods are allowed
}

// Define which roles can access which API routes
const ROUTE_PERMISSIONS: Record<string, RoutePermission> = {
  // Admin-only routes (full CRUD)
  '/api/users': { roles: ['admin'] },
  '/api/settings': { roles: ['admin'] },
  '/api/audit-log': { roles: ['admin'] },
  '/api/fees': { roles: ['admin'] },
  '/api/system': { roles: ['admin'] },
  '/api/budgets': { roles: ['admin'] },
  '/api/salaries': { roles: ['admin'] },
  '/api/expenses': { roles: ['admin'] },

  // Admin can manage incomes, teacher can read
  '/api/incomes': { roles: ['admin', 'teacher'] },
  '/api/financial': { roles: ['admin'] },

  // Routes where teacher can only read
  '/api/students': { roles: ['admin', 'teacher'] },
  '/api/teachers': { roles: ['admin', 'teacher'] },
  '/api/announcements': { roles: ['admin', 'teacher'] },
  '/api/classes': { roles: ['admin'] },

  // Routes accessible by both roles
  '/api/subjects': { roles: ['admin', 'teacher'] },
  '/api/subject-curriculum': { roles: ['admin', 'teacher'] },
  '/api/curriculum': { roles: ['admin', 'teacher'] },
  '/api/exams': { roles: ['admin', 'teacher'] },
  '/api/question-banks': { roles: ['admin', 'teacher'] },
  '/api/questions': { roles: ['admin', 'teacher'] },
  '/api/grading': { roles: ['admin', 'teacher'] },
  '/api/grade-book': { roles: ['admin', 'teacher'] },
  '/api/attendance': { roles: ['admin', 'teacher'] },
  '/api/calendar': { roles: ['admin', 'teacher'] },
  '/api/notifications': { roles: ['admin', 'teacher'] },
  '/api/student-report': { roles: ['admin', 'teacher'] },
  '/api/export': { roles: ['admin', 'teacher'] },
  '/api/filters': { roles: ['admin', 'teacher'] },
  '/api/analysis': { roles: ['admin', 'teacher'] },
  '/api/ai': { roles: ['admin', 'teacher'] },

  // ERP Module routes - both admin and teacher
  '/api/reports': { roles: ['admin', 'teacher'] },
  '/api/parents': { roles: ['admin', 'teacher'] },
  '/api/messages': { roles: ['admin', 'teacher'] },
  '/api/resources': { roles: ['admin', 'teacher'] },
  '/api/homework': { roles: ['admin', 'teacher'] },
  '/api/certificates': { roles: ['admin', 'teacher'] },

  // Parent portal routes
  '/api/portal': { roles: ['parent'] },
};

export function checkPermission(pathname: string, method: string, role: string): boolean {
  // Find the most specific matching permission
  const matchingKey = Object.keys(ROUTE_PERMISSIONS).find(key => pathname.startsWith(key));
  
  if (!matchingKey) {
    // If no specific permission defined, allow admin only
    return role === 'admin';
  }

  const permission = ROUTE_PERMISSIONS[matchingKey];
  
  // Check role
  if (!permission.roles.includes(role as UserRole)) {
    return false;
  }

  // Check method restriction
  if (permission.methods && permission.methods.length > 0) {
    return permission.methods.includes(method.toUpperCase());
  }

  return true;
}

export function getAuthUser(request: NextRequest): JWTPayload | null {
  try {
    const userId = request.headers.get('x-user-id');
    const username = request.headers.get('x-user-username');
    const displayName = request.headers.get('x-user-display-name');
    const role = request.headers.get('x-user-role');
    
    if (userId && username && role) {
      return { userId, username, displayName: displayName || '', role };
    }
    
    // Fallback to cookie-based auth
    return getUserFromCookie(request.headers.get('cookie'));
  } catch {
    return null;
  }
}

// Simple in-memory rate limiter
const loginAttempts = new Map<string, { count: number; lastAttempt: number }>();

export function checkRateLimit(identifier: string, maxAttempts: number = 5, windowMs: number = 900000): boolean {
  const now = Date.now();
  const record = loginAttempts.get(identifier);
  
  if (!record || now - record.lastAttempt > windowMs) {
    loginAttempts.set(identifier, { count: 1, lastAttempt: now });
    return true;
  }
  
  if (record.count >= maxAttempts) {
    return false;
  }
  
  record.count++;
  record.lastAttempt = now;
  return true;
}
