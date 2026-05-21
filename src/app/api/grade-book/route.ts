import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
import { authenticateRequest, safeParseBody } from '@/lib/api-auth';
import type { NextRequest } from 'next/server';

export async function GET(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  try {
    const { searchParams } = new URL(request.url);
    const grade = searchParams.get('grade');
    const studentId = searchParams.get('studentId');
    const subject = searchParams.get('subject');
    const semester = searchParams.get('semester');
    const report = searchParams.get('report');

    if (report === 'student' && studentId) {
      const grades = await db.studentGrade.findMany({
        where: { studentId },
        orderBy: [{ semester: 'asc' }, { subject: 'asc' }],
      });

      if (grades.length === 0) {
        return NextResponse.json({ studentId, subjects: [], summary: {} });
      }

      // Group by subject
      const subjectMap: Record<string, typeof grades> = {};
      for (const g of grades) {
        const key = g.subject || 'غير محدد';
        if (!subjectMap[key]) subjectMap[key] = [];
        subjectMap[key].push(g);
      }

      const subjects = Object.entries(subjectMap).map(([subj, records]) => {
        const getVal = (r: typeof records[0]) => r.percentage !== null && r.percentage !== undefined
          ? r.percentage
          : (r.maxScore > 0 ? (r.score / r.maxScore) * 100 : 0);
        const avgScore = records.reduce((sum, r) => sum + getVal(r), 0) / records.length;
        const maxScore = Math.max(...records.map((r) => getVal(r)));
        return {
          subject: subj,
          records,
          average: Math.round(avgScore * 10) / 10,
          highest: Math.round(maxScore * 10) / 10,
          count: records.length,
        };
      });

      const totalAvg = subjects.length > 0
        ? Math.round(subjects.reduce((s, sub) => s + sub.average, 0) / subjects.length * 10) / 10
        : 0;

      return NextResponse.json({
        studentId,
        studentName: grades[0]?.studentName,
        grade: grades[0]?.grade,
        section: grades[0]?.section,
        subjects,
        overallAverage: totalAvg,
      });
    }

    const where: Record<string, unknown> = {};
    if (grade) where.grade = grade;
    if (studentId) where.studentId = studentId;
    if (subject) where.subject = subject;
    if (semester) where.semester = semester;

    const pageParam = searchParams.get('page');
    const limitParam = searchParams.get('limit');
    const hasPagination = pageParam !== null || limitParam !== null;
    const page = Math.max(1, parseInt(pageParam || '1', 10) || 1);
    const limit = Math.max(1, parseInt(limitParam || '50', 10) || 50);
    const skip = (page - 1) * limit;

    const total = await db.studentGrade.count({ where });

    const grades = await db.studentGrade.findMany({
      where,
      orderBy: [{ createdAt: 'desc' }],
      ...(hasPagination ? { skip, take: limit } : {}),
    });

    if (hasPagination) {
      return NextResponse.json({ data: grades, total, page, totalPages: Math.ceil(total / limit) });
    }
    return NextResponse.json({ data: grades, total });
  } catch (error) {
    console.error('GET /api/grade-book error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء جلب بيانات دفتر الدرجات' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  const parsed = await safeParseBody(request);
  if (parsed instanceof NextResponse) return parsed;
  const body = parsed.body;

  try {
    if (!body.studentName || !body.subject || body.score === undefined || !body.maxScore) {
      return NextResponse.json({ error: 'البيانات المطلوبة غير مكتملة' }, { status: 400 });
    }

    const percentage = body.maxScore > 0 ? Math.round((body.score / body.maxScore) * 1000) / 10 : 0;

    // Simple grade label assignment
    let gradeLabel: string | null = null;
    if (percentage >= 90) gradeLabel = 'ممتاز';
    else if (percentage >= 80) gradeLabel = 'جيد جداً';
    else if (percentage >= 70) gradeLabel = 'جيد';
    else if (percentage >= 60) gradeLabel = 'مقبول';
    else gradeLabel = 'راسب';

    const grade = await db.studentGrade.create({
      data: {
        studentId: body.studentId || null,
        studentName: body.studentName,
        grade: body.grade || null,
        section: body.section || null,
        subject: body.subject,
        semester: body.semester || null,
        examType: body.examType || null,
        score: body.score,
        maxScore: body.maxScore,
        percentage,
        gradeLabel,
        notes: body.notes || null,
      },
    });

    return NextResponse.json(grade);
  } catch (error) {
    console.error('POST /api/grade-book error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء تسجيل الدرجة' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  const parsed = await safeParseBody(request);
  if (parsed instanceof NextResponse) return parsed;
  const body = parsed.body;

  try {
    if (!body.id) {
      return NextResponse.json({ error: 'معرف السجل مطلوب' }, { status: 400 });
    }

    const existing = await db.studentGrade.findUnique({ where: { id: body.id } });
    if (!existing) {
      return NextResponse.json({ error: 'سجل الدرجة غير موجود' }, { status: 404 });
    }

    const score = body.score !== undefined ? body.score : existing.score;
    const maxScore = body.maxScore !== undefined ? body.maxScore : existing.maxScore;
    const percentage = maxScore > 0 ? Math.round((score / maxScore) * 1000) / 10 : 0;

    let gradeLabel: string | null = null;
    if (percentage >= 90) gradeLabel = 'ممتاز';
    else if (percentage >= 80) gradeLabel = 'جيد جداً';
    else if (percentage >= 70) gradeLabel = 'جيد';
    else if (percentage >= 60) gradeLabel = 'مقبول';
    else gradeLabel = 'راسب';

    const updated = await db.studentGrade.update({
      where: { id: body.id },
      data: {
        studentName: body.studentName ?? existing.studentName,
        grade: body.grade !== undefined ? (body.grade || null) : existing.grade,
        section: body.section !== undefined ? (body.section || null) : existing.section,
        subject: body.subject ?? existing.subject,
        semester: body.semester !== undefined ? (body.semester || null) : existing.semester,
        examType: body.examType !== undefined ? (body.examType || null) : existing.examType,
        score,
        maxScore,
        percentage,
        gradeLabel,
        notes: body.notes !== undefined ? (body.notes || null) : existing.notes,
      },
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error('PUT /api/grade-book error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء تحديث الدرجة' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ error: 'معرف السجل مطلوب' }, { status: 400 });
    }

    await db.studentGrade.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('DELETE /api/grade-book error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء حذف سجل الدرجة' }, { status: 500 });
  }
}
