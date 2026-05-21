import { db } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';
import { authenticateRequest, safeParseBody } from '@/lib/api-auth';

// Grade name shortcuts for auto-generation
const gradeShort: Record<string, string> = {
  'الصف السابع': 'سابع',
  'الصف الثامن': 'ثامن',
  'الأول الثانوي': 'أول ثانوي',
  'الثاني الثانوي': 'ثاني ثانوي',
};

const semesterShort: Record<string, string> = {
  'النصف الأول': 'نصف أول',
  'النصف الثاني': 'نصف ثاني',
};

export async function GET(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  try {
    const { searchParams } = new URL(request.url);
    const grade = searchParams.get('grade');
    const semester = searchParams.get('semester');
    const examType = searchParams.get('examType');
    const subjectId = searchParams.get('subjectId');

    const where: Record<string, unknown> = {};
    if (grade) where.grade = grade;
    if (semester) where.semester = semester;
    if (examType) where.examType = examType;
    if (subjectId) where.subjectId = subjectId;

    const banks = await db.questionBank.findMany({
      where: Object.keys(where).length > 0 ? where : undefined,
      include: { _count: { select: { questions: true, exams: true } } },
      orderBy: { createdAt: 'desc' },
    });
    return NextResponse.json(banks);
  } catch (error) {
    console.error('GET /api/question-banks error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء جلب بنوك الأسئلة' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  const parsed = await safeParseBody(request);
  if (parsed instanceof NextResponse) return parsed;
  const body = parsed.body;

  try {
    if (!body.name || !body.subject) {
      return NextResponse.json({ error: 'اسم البنك والمادة مطلوبان' }, { status: 400 });
    }

    // Find subject by subjectId if provided, use its name
    let subjectName = body.subject;
    if (body.subjectId) {
      try {
        const schoolSubject = await db.schoolSubject.findUnique({
          where: { id: body.subjectId },
        });
        if (schoolSubject) {
          subjectName = schoolSubject.name;
        }
      } catch {
        // subject not found, keep the provided name
      }
    }

    // Auto-generate name if not provided
    let bankName = body.name;
    if (!bankName || bankName.trim() === '') {
      const parts = [subjectName];
      if (body.grade) parts.push(gradeShort[body.grade] || body.grade);
      if (body.semester) parts.push(semesterShort[body.semester] || body.semester);
      if (body.examType) parts.push(body.examType);
      bankName = parts.join(' - ');
    }

    const bank = await db.questionBank.create({
      data: {
        name: bankName,
        subject: subjectName,
        grade: body.grade || null,
        semester: body.semester || null,
        examType: body.examType || null,
        subjectId: body.subjectId || null,
        createdBy: body.createdBy || 'SYSTEM_USER',
      },
    });
    return NextResponse.json(bank);
  } catch (error) {
    console.error('POST /api/question-banks error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء إنشاء بنك الأسئلة' }, { status: 500 });
  }
}
