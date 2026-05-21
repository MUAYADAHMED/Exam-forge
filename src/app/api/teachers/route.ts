import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
import { authenticateRequest, safeParseBody } from '@/lib/api-auth';
import type { NextRequest } from 'next/server';

export async function GET(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  try {
    const { searchParams } = new URL(request.url);
    const grade = searchParams.get('grade');
    const search = searchParams.get('search');

    const where: Record<string, unknown> = {};

    if (grade) {
      where.grades = { contains: grade };
    }

    if (search) {
      where.OR = [
        { name: { contains: search } },
        { phone: { contains: search } },
        { email: { contains: search } },
      ];
    }

    const teachers = await db.teacher.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json(teachers);
  } catch (error) {
    console.error('GET /api/teachers error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء جلب بيانات المعلمين' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  const parsed = await safeParseBody(request);
  if (parsed instanceof NextResponse) return parsed;
  const body = parsed.body;

  try {
    if (!body.name) {
      return NextResponse.json({ error: 'اسم المعلم مطلوب' }, { status: 400 });
    }

    const teacher = await db.teacher.create({
      data: {
        name: body.name,
        phone: body.phone || null,
        email: body.email || null,
        subjectIds: body.subjectIds ? JSON.stringify(body.subjectIds) : null,
        grades: body.grades ? JSON.stringify(body.grades) : null,
        sectionIds: body.sectionIds ? JSON.stringify(body.sectionIds) : null,
      },
    });

    return NextResponse.json(teacher);
  } catch (error) {
    console.error('POST /api/teachers error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء إنشاء المعلم' }, { status: 500 });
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
      return NextResponse.json({ error: 'معرف المعلم مطلوب' }, { status: 400 });
    }

    const existing = await db.teacher.findUnique({ where: { id: body.id } });
    if (!existing) {
      return NextResponse.json({ error: 'المعلم غير موجود' }, { status: 404 });
    }

    const teacher = await db.teacher.update({
      where: { id: body.id },
      data: {
        name: body.name ?? existing.name,
        phone: body.phone !== undefined ? (body.phone || null) : existing.phone,
        email: body.email !== undefined ? (body.email || null) : existing.email,
        subjectIds: body.subjectIds ? JSON.stringify(body.subjectIds) : (body.subjectIds === null ? null : existing.subjectIds),
        grades: body.grades ? JSON.stringify(body.grades) : (body.grades === null ? null : existing.grades),
        sectionIds: body.sectionIds ? JSON.stringify(body.sectionIds) : (body.sectionIds === null ? null : existing.sectionIds),
        isActive: body.isActive !== undefined ? body.isActive : existing.isActive,
      },
    });

    return NextResponse.json(teacher);
  } catch (error) {
    console.error('PUT /api/teachers error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء تحديث بيانات المعلم' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ error: 'معرف المعلم مطلوب' }, { status: 400 });
    }

    await db.teacher.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('DELETE /api/teachers error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء حذف المعلم' }, { status: 500 });
  }
}
