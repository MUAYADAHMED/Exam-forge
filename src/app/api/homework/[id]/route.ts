import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
import { authenticateRequest, safeParseBody } from '@/lib/api-auth';
import type { NextRequest } from 'next/server';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  try {
    const { id } = await params;
    const homework = await db.homework.findUnique({
      where: { id },
      include: {
        _count: { select: { submissions: true } },
      },
    });

    if (!homework) {
      return NextResponse.json({ error: 'الواجب غير موجود' }, { status: 404 });
    }

    return NextResponse.json({
      ...homework,
      submissionCount: homework._count.submissions,
      _count: undefined,
    });
  } catch (error) {
    console.error('GET /api/homework/[id] error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء جلب الواجب' }, { status: 500 });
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
    const existing = await db.homework.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: 'الواجب غير موجود' }, { status: 404 });
    }

    // Validate status
    if (body.status && !['active', 'closed', 'graded'].includes(body.status)) {
      return NextResponse.json({ error: 'حالة غير صالحة. يجب أن تكون: active, closed, graded' }, { status: 400 });
    }

    // Validate maxScore
    if (body.maxScore !== undefined && (typeof body.maxScore !== 'number' || body.maxScore <= 0)) {
      return NextResponse.json({ error: 'الدرجة العظمى يجب أن تكون رقماً أكبر من صفر' }, { status: 400 });
    }

    const updated = await db.homework.update({
      where: { id },
      data: {
        title: body.title ?? existing.title,
        description: body.description !== undefined ? (body.description || null) : existing.description,
        subject: body.subject !== undefined ? (body.subject || null) : existing.subject,
        grade: body.grade !== undefined ? (body.grade || null) : existing.grade,
        section: body.section !== undefined ? (body.section || null) : existing.section,
        dueDate: body.dueDate !== undefined ? (body.dueDate || null) : existing.dueDate,
        status: body.status ?? existing.status,
        maxScore: body.maxScore ?? existing.maxScore,
        attachments: body.attachments !== undefined ? (body.attachments || null) : existing.attachments,
        notes: body.notes !== undefined ? (body.notes || null) : existing.notes,
      },
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error('PUT /api/homework/[id] error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء تحديث الواجب' }, { status: 500 });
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
    const existing = await db.homework.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: 'الواجب غير موجود' }, { status: 404 });
    }

    await db.homework.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('DELETE /api/homework/[id] error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء حذف الواجب' }, { status: 500 });
  }
}
