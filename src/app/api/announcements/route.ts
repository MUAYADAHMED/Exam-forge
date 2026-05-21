import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
import { authenticateRequest, safeParseBody } from '@/lib/api-auth';
import type { NextRequest } from 'next/server';

export async function GET(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type');
    const grade = searchParams.get('grade');
    const active = searchParams.get('active');

    const where: Record<string, unknown> = {};

    if (active === 'true') where.isActive = true;
    if (active === 'false') where.isActive = false;
    if (type) where.type = type;
    if (grade) where.grade = grade;

    const announcements = await db.announcement.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json(announcements);
  } catch (error) {
    console.error('GET /api/announcements error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء جلب الإعلانات' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  const parsed = await safeParseBody(request);
  if (parsed instanceof NextResponse) return parsed;
  const body = parsed.body;

  try {
    if (!body.title || !body.content) {
      return NextResponse.json({ error: 'العنوان والمحتوى مطلوبان' }, { status: 400 });
    }

    const announcement = await db.announcement.create({
      data: {
        title: body.title,
        content: body.content,
        type: body.type || 'info',
        grade: body.grade || null,
        createdBy: body.createdBy || null,
      },
    });

    return NextResponse.json(announcement);
  } catch (error) {
    console.error('POST /api/announcements error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء إنشاء الإعلان' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  const parsed = await safeParseBody(request);
  if (parsed instanceof NextResponse) return parsed;
  const body = parsed.body;

  try {
    if (!body.id) {
      return NextResponse.json({ error: 'معرف الإعلان مطلوب' }, { status: 400 });
    }

    const existing = await db.announcement.findUnique({ where: { id: body.id } });
    if (!existing) {
      return NextResponse.json({ error: 'الإعلان غير موجود' }, { status: 404 });
    }

    const updated = await db.announcement.update({
      where: { id: body.id },
      data: {
        title: body.title ?? existing.title,
        content: body.content ?? existing.content,
        type: body.type ?? existing.type,
        grade: body.grade !== undefined ? (body.grade || null) : existing.grade,
        isActive: body.isActive !== undefined ? body.isActive : existing.isActive,
      },
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error('PUT /api/announcements error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء تحديث الإعلان' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ error: 'معرف الإعلان مطلوب' }, { status: 400 });
    }

    await db.announcement.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('DELETE /api/announcements error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء حذف الإعلان' }, { status: 500 });
  }
}
