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
    const exam = await db.exam.findUnique({
      where: { id },
      include: {
        bank: true,
        models: {
          include: { questions: { orderBy: { questionOrder: 'asc' } } },
          orderBy: { modelNumber: 'asc' },
        },
      },
    });
    if (!exam) return NextResponse.json({ error: 'لم يتم العثور على الاختبار' }, { status: 404 });
    return NextResponse.json(exam);
  } catch (error) {
    console.error('GET /api/exams/[id] error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء جلب بيانات الاختبار' }, { status: 500 });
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
    await db.exam.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('DELETE /api/exams/[id] error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء حذف الاختبار' }, { status: 500 });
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
    const exam = await db.exam.update({
      where: { id },
      data: {
        title: body.title !== undefined ? body.title : undefined,
        status: body.status !== undefined ? body.status : undefined,
        tfCount: body.tfCount !== undefined ? body.tfCount : undefined,
        mcCount: body.mcCount !== undefined ? body.mcCount : undefined,
        modelsCount: body.modelsCount !== undefined ? body.modelsCount : undefined,
        schoolName: body.schoolName !== undefined ? body.schoolName : undefined,
        essayCount: body.essayCount !== undefined ? body.essayCount : undefined,
        notes: body.notes !== undefined ? body.notes : undefined,
      },
    });
    return NextResponse.json(exam);
  } catch (error) {
    console.error('PUT /api/exams/[id] error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء تحديث الاختبار' }, { status: 500 });
  }
}
