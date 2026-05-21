import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
import { authenticateRequest, safeParseBody } from '@/lib/api-auth';
import type { NextRequest } from 'next/server';

export async function GET(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  try {
    const { searchParams } = new URL(request.url);
    const pageParam = searchParams.get('page');
    const limitParam = searchParams.get('limit');
    const hasPagination = pageParam !== null || limitParam !== null;
    const page = Math.max(1, parseInt(pageParam || '1', 10) || 1);
    const limit = Math.max(1, parseInt(limitParam || '50', 10) || 50);
    const skip = (page - 1) * limit;

    const total = await db.student.count();

    const students = await db.student.findMany({
      orderBy: { createdAt: 'desc' },
      ...(hasPagination ? { skip, take: limit } : {}),
      include: {
        classSection: {
          select: {
            id: true,
            name: true,
            grade: true,
            sectionType: true,
          },
        },
      },
    });

    if (hasPagination) {
      return NextResponse.json({ data: students, total, page, totalPages: Math.ceil(total / limit) });
    }
    return NextResponse.json({ data: students, total });
  } catch (error) {
    console.error('GET /api/students error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء جلب بيانات الطلاب' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  const parsed = await safeParseBody(request);
  if (parsed instanceof NextResponse) return parsed;
  const body = parsed.body;

  // Validate required fields
  if (!body.name || typeof body.name !== 'string' || !body.name.trim()) {
    return NextResponse.json({ error: 'اسم الطالب مطلوب' }, { status: 400 });
  }

  if (!body.studentId || typeof body.studentId !== 'string' || !body.studentId.trim()) {
    return NextResponse.json({ error: 'رقم الطالب مطلوب' }, { status: 400 });
  }

  if (!body.grade || typeof body.grade !== 'string' || !body.grade.trim()) {
    return NextResponse.json({ error: 'الصف مطلوب' }, { status: 400 });
  }

  // Check for duplicate studentId
  const existing = await db.student.findFirst({
    where: { studentId: body.studentId.trim() },
  });
  if (existing) {
    return NextResponse.json({ error: 'رقم الطالب موجود مسبقاً' }, { status: 409 });
  }

  try {
    const student = await db.student.create({
      data: {
        name: body.name.trim(),
        studentId: body.studentId.trim() || null,
        grade: body.grade.trim() || null,
        classSectionId: body.classSectionId || null,
      },
      include: {
        classSection: {
          select: {
            id: true,
            name: true,
            grade: true,
            sectionType: true,
          },
        },
      },
    });
    return NextResponse.json(student, { status: 201 });
  } catch (error) {
    console.error('POST /api/students error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء إنشاء الطالب' }, { status: 500 });
  }
}
