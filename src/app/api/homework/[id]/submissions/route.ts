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
    const { searchParams } = new URL(request.url);
    const takeParam = searchParams.get('take');
    const skipParam = searchParams.get('skip');

    // Verify homework exists
    const homework = await db.homework.findUnique({ where: { id } });
    if (!homework) {
      return NextResponse.json({ error: 'الواجب غير موجود' }, { status: 404 });
    }

    const take = Math.min(Math.max(parseInt(takeParam || '20', 10) || 20, 1), 100);
    const skip = Math.max(parseInt(skipParam || '0', 10) || 0, 0);

    const [submissions, total] = await Promise.all([
      db.homeworkSubmission.findMany({
        where: { homeworkId: id },
        orderBy: { submittedAt: 'desc' },
        take,
        skip,
      }),
      db.homeworkSubmission.count({ where: { homeworkId: id } }),
    ]);

    return NextResponse.json({
      data: submissions,
      total,
      take,
      skip,
      hasMore: skip + take < total,
    });
  } catch (error) {
    console.error('GET /api/homework/[id]/submissions error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء جلب التسليمات' }, { status: 500 });
  }
}

export async function POST(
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

    // Verify homework exists
    const homework = await db.homework.findUnique({ where: { id } });
    if (!homework) {
      return NextResponse.json({ error: 'الواجب غير موجود' }, { status: 404 });
    }

    // Check if homework is closed
    if (homework.status === 'closed') {
      return NextResponse.json({ error: 'لا يمكن التسليم - الواجب مغلق' }, { status: 400 });
    }

    if (!body.studentId && !body.studentName) {
      return NextResponse.json({ error: 'معرف الطالب أو اسمه مطلوب' }, { status: 400 });
    }

    // Duplicate check: same student can't submit twice for same homework
    if (body.studentId) {
      const existingSubmission = await db.homeworkSubmission.findUnique({
        where: { homeworkId_studentId: { homeworkId: id, studentId: body.studentId } },
      });
      if (existingSubmission) {
        return NextResponse.json({ error: 'الطالب قام بالتسليم مسبقاً لهذا الواجب' }, { status: 409 });
      }
    }

    const submission = await db.homeworkSubmission.create({
      data: {
        homeworkId: id,
        studentId: body.studentId || null,
        studentName: body.studentName || null,
        content: body.content || null,
        fileUrl: body.fileUrl || null,
        fileName: body.fileName || null,
        status: body.status || 'submitted',
        maxScore: body.maxScore || homework.maxScore,
      },
    });

    return NextResponse.json(submission, { status: 201 });
  } catch (error) {
    console.error('POST /api/homework/[id]/submissions error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء إنشاء التسليم' }, { status: 500 });
  }
}
