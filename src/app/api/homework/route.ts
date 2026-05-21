import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
import { authenticateRequest, safeParseBody } from '@/lib/api-auth';
import type { NextRequest } from 'next/server';

export async function GET(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const grade = searchParams.get('grade');
    const subject = searchParams.get('subject');
    const takeParam = searchParams.get('take');
    const skipParam = searchParams.get('skip');

    const where: Record<string, unknown> = {};
    if (status) where.status = status;
    if (grade) where.grade = grade;
    if (subject) where.subject = subject;

    const take = Math.min(Math.max(parseInt(takeParam || '20', 10) || 20, 1), 100);
    const skip = Math.max(parseInt(skipParam || '0', 10) || 0, 0);

    const [homeworks, total] = await Promise.all([
      db.homework.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take,
        skip,
        include: {
          _count: { select: { submissions: true } },
        },
      }),
      db.homework.count({ where }),
    ]);

    return NextResponse.json({
      data: homeworks.map((h) => ({
        ...h,
        submissionCount: h._count.submissions,
        _count: undefined,
      })),
      total,
      take,
      skip,
      hasMore: skip + take < total,
    });
  } catch (error) {
    console.error('GET /api/homework error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء جلب الواجبات' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  const parsed = await safeParseBody(request);
  if (parsed instanceof NextResponse) return parsed;
  const body = parsed.body;

  try {
    if (!body.title) {
      return NextResponse.json({ error: 'عنوان الواجب مطلوب' }, { status: 400 });
    }

    const homework = await db.homework.create({
      data: {
        title: body.title,
        description: body.description || null,
        subject: body.subject || null,
        grade: body.grade || null,
        section: body.section || null,
        dueDate: body.dueDate || null,
        status: body.status || 'active',
        maxScore: body.maxScore || 100,
        attachments: body.attachments || null,
        notes: body.notes || null,
        createdBy: auth.user.username || null,
      },
    });

    return NextResponse.json(homework, { status: 201 });
  } catch (error) {
    console.error('POST /api/homework error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء إنشاء الواجب' }, { status: 500 });
  }
}
