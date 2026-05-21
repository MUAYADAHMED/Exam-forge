import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
import { authenticateRequest, safeParseBody } from '@/lib/api-auth';
import type { NextRequest } from 'next/server';

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  try {
    const { id } = await params;
    await db.question.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('DELETE /api/questions/[id] error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء حذف السؤال' }, { status: 500 });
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
    const question = await db.question.update({
      where: { id },
      data: {
        text: body.text !== undefined ? body.text : undefined,
        type: body.type !== undefined ? body.type : undefined,
        choices: body.choices !== undefined ? (typeof body.choices === 'string' ? body.choices : JSON.stringify(body.choices)) : undefined,
        correctAnswer: body.correctAnswer !== undefined ? body.correctAnswer : undefined,
        topic: body.topic !== undefined ? body.topic : undefined,
        difficulty: body.difficulty !== undefined ? body.difficulty : undefined,
        orderIndex: body.orderIndex !== undefined ? body.orderIndex : undefined,
      },
    });
    return NextResponse.json(question);
  } catch (error) {
    console.error('PUT /api/questions/[id] error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء تحديث السؤال' }, { status: 500 });
  }
}
