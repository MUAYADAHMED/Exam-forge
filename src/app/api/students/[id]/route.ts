import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
import { authenticateRequest, safeParseBody } from '@/lib/api-auth';
import { Prisma } from '@prisma/client';
import type { NextRequest } from 'next/server';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  try {
    const { id } = await params;
    const student = await db.student.findUnique({
      where: { id },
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
    if (!student) {
      return NextResponse.json({ error: 'الطالب غير موجود' }, { status: 404 });
    }
    return NextResponse.json(student);
  } catch (error) {
    console.error('GET /api/students/[id] error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء جلب بيانات الطالب' }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  try {
    const { id } = await params;

    const existing = await db.student.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: 'الطالب غير موجود' }, { status: 404 });
    }

    await db.student.delete({ where: { id } });
    return NextResponse.json({ success: true, message: 'تم حذف الطالب بنجاح' });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P2003') {
        return NextResponse.json({ error: 'لا يمكن حذف الطالب بسبب وجود سجلات مرتبطة (درجات/حضور/رسوم)' }, { status: 409 });
      }
    }
    console.error('DELETE /api/students/[id] error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء حذف الطالب' }, { status: 500 });
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  const parsed = await safeParseBody(request);
  if (parsed instanceof NextResponse) return parsed;
  const body = parsed.body;

  try {
    const { id } = await params;

    const existing = await db.student.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: 'الطالب غير موجود' }, { status: 404 });
    }

    if (body.studentId) {
      const duplicate = await db.student.findFirst({
        where: { studentId: body.studentId, NOT: { id } },
      });
      if (duplicate) {
        return NextResponse.json({ error: 'رقم الطالب موجود مسبقاً' }, { status: 409 });
      }
    }

    const student = await db.student.update({
      where: { id },
      data: {
        name: body.name !== undefined ? body.name : undefined,
        studentId: body.studentId !== undefined ? body.studentId : undefined,
        grade: body.grade !== undefined ? body.grade : undefined,
        classSectionId: body.classSectionId !== undefined ? body.classSectionId : undefined,
        classRoom: body.classRoom !== undefined ? body.classRoom : undefined,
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
    return NextResponse.json(student);
  } catch (error) {
    console.error('PUT /api/students/[id] error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء تحديث بيانات الطالب' }, { status: 500 });
  }
}
