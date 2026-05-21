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
    const submission = await db.homeworkSubmission.findUnique({ where: { id } });

    if (!submission) {
      return NextResponse.json({ error: 'التسليم غير موجود' }, { status: 404 });
    }

    return NextResponse.json(submission);
  } catch (error) {
    console.error('GET /api/homework/submissions/[id] error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء جلب التسليم' }, { status: 500 });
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
    const existing = await db.homeworkSubmission.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: 'التسليم غير موجود' }, { status: 404 });
    }

    // Validate score/maxScore numbers
    if (body.score !== undefined) {
      const score = Number(body.score);
      if (isNaN(score) || score < 0) {
        return NextResponse.json({ error: 'الدرجة يجب أن تكون رقماً غير سالب' }, { status: 400 });
      }
      body.score = score;
    }

    if (body.maxScore !== undefined) {
      const maxScore = Number(body.maxScore);
      if (isNaN(maxScore) || maxScore <= 0) {
        return NextResponse.json({ error: 'الدرجة العظمى يجب أن تكون رقماً أكبر من صفر' }, { status: 400 });
      }
      body.maxScore = maxScore;
    }

    // If score is being set, validate it doesn't exceed maxScore
    const finalScore = body.score !== undefined ? body.score : existing.score;
    const finalMaxScore = body.maxScore !== undefined ? body.maxScore : existing.maxScore;
    if (finalScore !== null && finalMaxScore !== null && finalScore > finalMaxScore) {
      return NextResponse.json({ error: 'الدرجة لا يمكن أن تتجاوز الدرجة العظمى' }, { status: 400 });
    }

    const updated = await db.homeworkSubmission.update({
      where: { id },
      data: {
        score: body.score !== undefined ? body.score : existing.score,
        maxScore: body.maxScore !== undefined ? body.maxScore : existing.maxScore,
        feedback: body.feedback !== undefined ? (body.feedback || null) : existing.feedback,
        status: body.status ?? existing.status,
        content: body.content !== undefined ? (body.content || null) : existing.content,
        fileUrl: body.fileUrl !== undefined ? (body.fileUrl || null) : existing.fileUrl,
        fileName: body.fileName !== undefined ? (body.fileName || null) : existing.fileName,
        gradedAt: body.score !== undefined ? new Date().toISOString() : existing.gradedAt,
        gradedBy: body.score !== undefined ? (auth.user.username || null) : existing.gradedBy,
      },
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error('PUT /api/homework/submissions/[id] error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء تحديث التسليم' }, { status: 500 });
  }
}
