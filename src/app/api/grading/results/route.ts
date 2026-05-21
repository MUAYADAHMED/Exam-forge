import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
import { authenticateRequest } from '@/lib/api-auth';
import type { NextRequest } from 'next/server';

export async function GET(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  try {
    const url = new URL(request.url);
    const studentId = url.searchParams.get('studentId');
    const subject = url.searchParams.get('subject');
    const startDate = url.searchParams.get('startDate');
    const endDate = url.searchParams.get('endDate');

    const where: Record<string, unknown> = {};
    if (studentId) where.studentId = studentId;

    if (startDate || endDate) {
      const dateConditions: Record<string, unknown> = {};
      if (startDate) dateConditions.gte = new Date(startDate);
      if (endDate) dateConditions.lte = new Date(endDate);
      where.createdAt = dateConditions;
    }

    const results = await db.result.findMany({
      where,
      include: {
        sheet: {
          select: { examId: true },
        },
        model: {
          include: {
            exam: {
              select: { id: true, title: true, bank: { select: { subject: true } } },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    // Enrich results with exam info (try model first, then sheet)
    let enriched = results.map(r => {
      const examTitle = r.model?.exam?.title || null;
      const examId = r.model?.exam?.id || r.sheet?.examId || null;
      const subjectName = r.model?.exam?.bank?.subject || null;
      return {
        ...r,
        examId,
        examTitle,
        subject: subjectName,
      };
    });

    // Filter by subject in JavaScript since it's from a related table
    if (subject) {
      enriched = enriched.filter(r => r.subject === subject);
    }

    return NextResponse.json(enriched);
  } catch (error) {
    console.error('GET /api/grading/results error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء جلب النتائج' }, { status: 500 });
  }
}
