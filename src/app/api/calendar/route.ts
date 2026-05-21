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
    const month = searchParams.get('month');
    const grade = searchParams.get('grade');

    const where: Record<string, unknown> = {};
    if (type) where.type = type;
    if (grade) where.grade = grade;
    if (month) {
      where.startDate = { startsWith: month };
    }

    const events = await db.academicEvent.findMany({
      where,
      orderBy: { startDate: 'asc' },
    });

    return NextResponse.json(events);
  } catch (error) {
    console.error('GET /api/calendar error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء جلب بيانات التقويم' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  const parsed = await safeParseBody(request);
  if (parsed instanceof NextResponse) return parsed;
  const body = parsed.body;

  try {
    if (!body.title || !body.startDate) {
      return NextResponse.json({ error: 'عنوان وتاريخ البدء مطلوبان' }, { status: 400 });
    }

    const event = await db.academicEvent.create({
      data: {
        title: body.title,
        description: body.description || null,
        startDate: body.startDate,
        endDate: body.endDate || null,
        type: body.type || 'event',
        grade: body.grade || null,
      },
    });

    return NextResponse.json(event);
  } catch (error) {
    console.error('POST /api/calendar error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء إنشاء الفعالية' }, { status: 500 });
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
      return NextResponse.json({ error: 'معرف الفعالية مطلوب' }, { status: 400 });
    }

    const existing = await db.academicEvent.findUnique({ where: { id: body.id } });
    if (!existing) {
      return NextResponse.json({ error: 'الفعالية غير موجودة' }, { status: 404 });
    }

    const updated = await db.academicEvent.update({
      where: { id: body.id },
      data: {
        title: body.title ?? existing.title,
        description: body.description !== undefined ? (body.description || null) : existing.description,
        startDate: body.startDate ?? existing.startDate,
        endDate: body.endDate !== undefined ? (body.endDate || null) : existing.endDate,
        type: body.type ?? existing.type,
        grade: body.grade !== undefined ? (body.grade || null) : existing.grade,
      },
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error('PUT /api/calendar error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء تحديث الفعالية' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ error: 'معرف الفعالية مطلوب' }, { status: 400 });
    }

    await db.academicEvent.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('DELETE /api/calendar error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء حذف الفعالية' }, { status: 500 });
  }
}
