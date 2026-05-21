import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
import { authenticateRequest } from '@/lib/api-auth';
import type { NextRequest } from 'next/server';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  try {
    const { id } = await params;
    const bank = await db.questionBank.findUnique({
      where: { id },
      include: {
        questions: { orderBy: { orderIndex: 'asc' } },
        _count: { select: { questions: true, exams: true } },
      },
    });
    if (!bank) return NextResponse.json({ error: 'لم يتم العثور على البنك' }, { status: 404 });
    return NextResponse.json(bank);
  } catch (error) {
    console.error('GET /api/question-banks/[id] error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء جلب بيانات بنك الأسئلة' }, { status: 500 });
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
    await db.questionBank.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('DELETE /api/question-banks/[id] error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء حذف بنك الأسئلة' }, { status: 500 });
  }
}
