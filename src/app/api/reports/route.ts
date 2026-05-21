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
    const semester = searchParams.get('semester');
    const takeParam = searchParams.get('take');
    const skipParam = searchParams.get('skip');

    const where: Record<string, unknown> = {};
    if (type) where.type = type;
    if (grade) where.grade = grade;
    if (semester) where.semester = semester;

    const take = Math.min(Math.max(parseInt(takeParam || '20', 10) || 20, 1), 100);
    const skip = Math.max(parseInt(skipParam || '0', 10) || 0, 0);

    const [reports, total] = await Promise.all([
      db.savedReport.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take,
        skip,
      }),
      db.savedReport.count({ where }),
    ]);

    return NextResponse.json({
      data: reports,
      total,
      take,
      skip,
      hasMore: skip + take < total,
    });
  } catch (error) {
    console.error('GET /api/reports error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء جلب التقارير' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  const parsed = await safeParseBody(request);
  if (parsed instanceof NextResponse) return parsed;
  const body = parsed.body;

  try {
    if (!body.title) {
      return NextResponse.json({ error: 'عنوان التقرير مطلوب' }, { status: 400 });
    }

    const report = await db.savedReport.create({
      data: {
        title: body.title,
        type: body.type || 'custom',
        parameters: body.parameters || null,
        description: body.description || null,
        grade: body.grade || null,
        semester: body.semester || null,
        dateFrom: body.dateFrom || null,
        dateTo: body.dateTo || null,
        createdBy: auth.user.username || null,
      },
    });

    return NextResponse.json(report, { status: 201 });
  } catch (error) {
    console.error('POST /api/reports error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء إنشاء التقرير' }, { status: 500 });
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
      return NextResponse.json({ error: 'معرف التقرير مطلوب' }, { status: 400 });
    }

    const existing = await db.savedReport.findUnique({ where: { id: body.id } });
    if (!existing) {
      return NextResponse.json({ error: 'التقرير غير موجود' }, { status: 404 });
    }

    const updated = await db.savedReport.update({
      where: { id: body.id },
      data: {
        title: body.title ?? existing.title,
        type: body.type ?? existing.type,
        parameters: body.parameters !== undefined ? (body.parameters || null) : existing.parameters,
        description: body.description !== undefined ? (body.description || null) : existing.description,
        grade: body.grade !== undefined ? (body.grade || null) : existing.grade,
        semester: body.semester !== undefined ? (body.semester || null) : existing.semester,
        dateFrom: body.dateFrom !== undefined ? (body.dateFrom || null) : existing.dateFrom,
        dateTo: body.dateTo !== undefined ? (body.dateTo || null) : existing.dateTo,
      },
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error('PUT /api/reports error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء تحديث التقرير' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ error: 'معرف التقرير مطلوب' }, { status: 400 });
    }

    const existing = await db.savedReport.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: 'التقرير غير موجود' }, { status: 404 });
    }

    await db.savedReport.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('DELETE /api/reports error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء حذف التقرير' }, { status: 500 });
  }
}
