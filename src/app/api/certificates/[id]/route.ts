import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
import { authenticateRequest, safeParseBody } from '@/lib/api-auth';
import type { NextRequest } from 'next/server';

// GET /api/certificates/[id] - Get a single certificate
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  try {
    const { id } = await params;
    const certificate = await db.certificate.findUnique({ where: { id } });
    if (!certificate) {
      return NextResponse.json({ error: 'الشهادة غير موجودة' }, { status: 404 });
    }
    return NextResponse.json(certificate);
  } catch (error) {
    console.error('GET /api/certificates/[id] error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء جلب الشهادة' }, { status: 500 });
  }
}

// PUT /api/certificates/[id] - Update a certificate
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
    const existing = await db.certificate.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: 'الشهادة غير موجودة' }, { status: 404 });
    }

    if (body.type) {
      const validTypes = ['appreciation', 'excellence', 'transfer', 'graduation', 'transcript', 'other'];
      if (!validTypes.includes(body.type)) {
        return NextResponse.json({ error: 'نوع الشهادة غير صالح' }, { status: 400 });
      }
    }

    if (body.studentName !== undefined && (!body.studentName || !body.studentName.trim())) {
      return NextResponse.json({ error: 'اسم الطالب مطلوب' }, { status: 400 });
    }

    const updated = await db.certificate.update({
      where: { id },
      data: {
        studentId: body.studentId !== undefined ? (body.studentId || null) : undefined,
        studentName: body.studentName !== undefined ? body.studentName.trim() : undefined,
        templateId: body.templateId !== undefined ? (body.templateId || null) : undefined,
        type: body.type !== undefined ? body.type : undefined,
        academicYear: body.academicYear !== undefined ? (body.academicYear || null) : undefined,
        grade: body.grade !== undefined ? (body.grade || null) : undefined,
        semester: body.semester !== undefined ? (body.semester || null) : undefined,
        subjects: body.subjects !== undefined
          ? (typeof body.subjects === 'string' ? body.subjects : JSON.stringify(body.subjects))
          : undefined,
        schoolName: body.schoolName !== undefined ? body.schoolName : undefined,
        issueDate: body.issueDate !== undefined ? (body.issueDate || null) : undefined,
        certificateNumber: body.certificateNumber !== undefined ? (body.certificateNumber || null) : undefined,
        notes: body.notes !== undefined ? (body.notes || null) : undefined,
        status: body.status !== undefined ? body.status : undefined,
      },
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error('PUT /api/certificates/[id] error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء تحديث الشهادة' }, { status: 500 });
  }
}

// PATCH /api/certificates/[id] - Partial update
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return PUT(request, { params });
}

// DELETE /api/certificates/[id] - Delete a certificate
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  try {
    const { id } = await params;
    const existing = await db.certificate.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: 'الشهادة غير موجودة' }, { status: 404 });
    }

    await db.certificate.delete({ where: { id } });
    return NextResponse.json({ success: true, message: 'تم حذف الشهادة بنجاح' });
  } catch (error) {
    console.error('DELETE /api/certificates/[id] error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء حذف الشهادة' }, { status: 500 });
  }
}
