import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
import { authenticateRequest, safeParseBody } from '@/lib/api-auth';
import type { NextRequest } from 'next/server';

export async function GET(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  try {
    const url = new URL(request.url);
    const page = parseInt(url.searchParams.get('page') || '1');
    const pageSize = parseInt(url.searchParams.get('pageSize') || '20');
    const skip = (page - 1) * pageSize;

    const type = url.searchParams.get('type');
    const studentId = url.searchParams.get('studentId');
    const status = url.searchParams.get('status');

    const where: Record<string, unknown> = {};
    if (type) where.type = type;
    if (studentId) where.studentId = studentId;
    if (status) where.status = status;

    const [items, total] = await Promise.all([
      db.certificate.findMany({
        where,
        take: pageSize,
        skip,
        orderBy: { createdAt: 'desc' },
      }),
      db.certificate.count({ where }),
    ]);

    return NextResponse.json({ data: items, total, page, pageSize, totalPages: Math.ceil(total / pageSize) });
  } catch (error) {
    console.error('GET /api/certificates error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء جلب الشهادات' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  const parsed = await safeParseBody(request);
  if (parsed instanceof NextResponse) return parsed;
  const body = parsed.body;

  try {
    if (!body.studentName || !body.studentName.trim()) {
      return NextResponse.json({ error: 'اسم الطالب مطلوب' }, { status: 400 });
    }

    if (!body.type) {
      return NextResponse.json({ error: 'نوع الشهادة مطلوب' }, { status: 400 });
    }

    const certificate = await db.certificate.create({
      data: {
        studentId: body.studentId || null,
        studentName: body.studentName.trim(),
        templateId: body.templateId || null,
        type: body.type,
        academicYear: body.academicYear || null,
        grade: body.grade || null,
        semester: body.semester || null,
        subjects: body.subjects || null,
        schoolName: body.schoolName || 'مدرسة النور',
        issueDate: body.issueDate || null,
        certificateNumber: body.certificateNumber || null,
        notes: body.notes || null,
        status: body.status || 'active',
        createdBy: auth.user.userId,
      },
    });

    return NextResponse.json(certificate, { status: 201 });
  } catch (error) {
    console.error('POST /api/certificates error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء إنشاء الشهادة' }, { status: 500 });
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
      return NextResponse.json({ error: 'معرف الشهادة مطلوب' }, { status: 400 });
    }

    const existing = await db.certificate.findUnique({ where: { id: body.id } });
    if (!existing) {
      return NextResponse.json({ error: 'الشهادة غير موجودة' }, { status: 404 });
    }

    const updateData: Record<string, unknown> = {};
    if (body.studentId !== undefined) updateData.studentId = body.studentId || null;
    if (body.studentName !== undefined) updateData.studentName = body.studentName.trim();
    if (body.templateId !== undefined) updateData.templateId = body.templateId || null;
    if (body.type !== undefined) updateData.type = body.type;
    if (body.academicYear !== undefined) updateData.academicYear = body.academicYear || null;
    if (body.grade !== undefined) updateData.grade = body.grade || null;
    if (body.semester !== undefined) updateData.semester = body.semester || null;
    if (body.subjects !== undefined) updateData.subjects = body.subjects || null;
    if (body.issueDate !== undefined) updateData.issueDate = body.issueDate || null;
    if (body.certificateNumber !== undefined) updateData.certificateNumber = body.certificateNumber || null;
    if (body.notes !== undefined) updateData.notes = body.notes || null;
    if (body.status !== undefined) updateData.status = body.status;

    const updated = await db.certificate.update({
      where: { id: body.id },
      data: updateData,
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error('PUT /api/certificates error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء تحديث الشهادة' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ error: 'معرف الشهادة مطلوب' }, { status: 400 });
    }

    await db.certificate.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('DELETE /api/certificates error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء حذف الشهادة' }, { status: 500 });
  }
}
