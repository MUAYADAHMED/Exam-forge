import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
import { authenticateRequest, safeParseBody } from '@/lib/api-auth';
import type { NextRequest } from 'next/server';

export async function GET(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  try {
    const { searchParams } = new URL(request.url);
    const bankId = searchParams.get('bankId');
    if (!bankId) return NextResponse.json({ error: 'bankId required' }, { status: 400 });

    const questions = await db.question.findMany({
      where: { bankId },
      orderBy: { orderIndex: 'asc' },
    });
    return NextResponse.json(questions);
  } catch (error) {
    console.error('GET /api/questions error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء جلب الأسئلة' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  const parsed = await safeParseBody(request);
  if (parsed instanceof NextResponse) return parsed;
  const body = parsed.body;

  try {
    if (!body.bankId || !body.type || !body.text || !body.correctAnswer) {
      return NextResponse.json({ error: 'bankId, type, text, and correctAnswer are required' }, { status: 400 });
    }
    const question = await db.question.create({
      data: {
        bankId: body.bankId,
        type: body.type,
        text: body.text,
        choices: body.choices ? JSON.stringify(body.choices) : null,
        correctAnswer: body.correctAnswer,
        rubric: body.rubric || null,
        maxScore: body.maxScore || (body.type === 'essay' ? 5 : 1),
        topic: body.topic || null,
        difficulty: body.difficulty || null,
        orderIndex: body.orderIndex || 0,
      },
    });
    return NextResponse.json(question);
  } catch (error) {
    console.error('POST /api/questions error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء إنشاء السؤال' }, { status: 500 });
  }
}
