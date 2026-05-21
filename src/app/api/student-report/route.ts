import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
import { authenticateRequest } from '@/lib/api-auth';
import type { NextRequest } from 'next/server';

export async function GET(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  try {
    const { searchParams } = new URL(request.url);
    const studentId = searchParams.get('studentId');
    const studentName = searchParams.get('studentName');

    if (!studentId && !studentName) {
      return NextResponse.json({ error: 'يجب تحديد studentId أو studentName' }, { status: 400 });
    }

    // Fetch student info from Student table
    const studentRecord = studentId
      ? await db.student.findFirst({ where: { studentId } })
      : studentName
        ? await db.student.findFirst({ where: { name: { contains: studentName } } })
        : null;

    // Build the where clause for results
    const whereClause: any = {};
    if (studentId) {
      whereClause.studentId = studentId;
    }
    if (studentName) {
      whereClause.studentName = { contains: studentName };
    }

    // Fetch all results for this student with related data
    const results = await db.result.findMany({
      where: whereClause,
      include: {
        sheet: {
          include: {
            model: {
              include: {
                exam: {
                  include: {
                    bank: true,
                  },
                },
              },
            },
          },
        },
        model: {
          include: {
            exam: {
              include: {
                bank: true,
              },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    // Enrich each result with exam/bank info
    const enrichedResults = results.map(r => {
      const model = r.model || r.sheet?.model;
      const exam = model?.exam;
      const bank = exam?.bank;
      return {
        id: r.id,
        studentName: r.studentName || studentRecord?.name || '',
        totalScore: r.totalScore,
        maxScore: r.maxScore,
        percentage: r.percentage,
        correctAnswers: r.correctAnswers,
        wrongAnswers: r.wrongAnswers,
        unanswered: r.unanswered,
        gradeLabel: r.gradeLabel,
        examTitle: exam?.title || '',
        examId: exam?.id || null,
        subject: bank?.subject || '',
        bankName: bank?.name || '',
        examType: exam?.examType || '',
        grade: exam?.grade || '',
        semester: exam?.semester || '',
        modelNumber: model?.modelNumber || null,
        createdAt: r.createdAt,
      };
    });

    // Calculate summary statistics
    const totalExams = enrichedResults.length;
    const percentages = enrichedResults.map(r => r.percentage || 0);
    const averageScore = totalExams > 0
      ? Math.round(percentages.reduce((a, b) => a + b, 0) / totalExams * 10) / 10
      : 0;
    const highestScore = totalExams > 0 ? Math.max(...percentages) : 0;
    const lowestScore = totalExams > 0 ? Math.min(...percentages) : 0;

    // Group by subject for subject-wise analysis
    const subjectMap = new Map<string, { subject: string; scores: number[]; examCount: number; totalCorrect: number; totalWrong: number; totalUnanswered: number }>();
    enrichedResults.forEach(r => {
      const subj = r.subject || 'غير محدد';
      if (!subjectMap.has(subj)) {
        subjectMap.set(subj, { subject: subj, scores: [], examCount: 0, totalCorrect: 0, totalWrong: 0, totalUnanswered: 0 });
      }
      const entry = subjectMap.get(subj)!;
      entry.scores.push(r.percentage || 0);
      entry.examCount++;
      entry.totalCorrect += r.correctAnswers || 0;
      entry.totalWrong += r.wrongAnswers || 0;
      entry.totalUnanswered += r.unanswered || 0;
    });

    const subjectAnalysis = Array.from(subjectMap.values()).map(s => ({
      subject: s.subject,
      average: s.scores.length > 0
        ? Math.round(s.scores.reduce((a, b) => a + b, 0) / s.scores.length * 10) / 10
        : 0,
      examCount: s.examCount,
      highest: Math.max(...s.scores),
      lowest: Math.min(...s.scores),
      totalCorrect: s.totalCorrect,
      totalWrong: s.totalWrong,
      totalUnanswered: s.totalUnanswered,
    })).sort((a, b) => b.average - a.average);

    // Find best subject
    const bestSubject = subjectAnalysis.length > 0
      ? subjectAnalysis.reduce((best, curr) => curr.average > best.average ? curr : best, subjectAnalysis[0])
      : null;

    // Grade label for average
    const getGradeLabel = (p: number) => {
      if (p >= 90) return { label: 'ممتاز', color: '#22c55e', bgColor: 'bg-green-100', textColor: 'text-green-700' };
      if (p >= 80) return { label: 'جيد جداً', color: '#3b82f6', bgColor: 'bg-blue-100', textColor: 'text-blue-700' };
      if (p >= 70) return { label: 'جيد', color: '#f59e0b', bgColor: 'bg-amber-100', textColor: 'text-amber-700' };
      if (p >= 60) return { label: 'مقبول', color: '#f97316', bgColor: 'bg-orange-100', textColor: 'text-orange-700' };
      return { label: 'راسب', color: '#ef4444', bgColor: 'bg-red-100', textColor: 'text-red-700' };
    };

    const overallGrade = getGradeLabel(averageScore);

    // Trend data (chronological)
    const trendData = [...enrichedResults].reverse().map(r => ({
      examTitle: r.examTitle || 'اختبار',
      subject: r.subject,
      percentage: r.percentage || 0,
      date: r.createdAt,
    }));

    // Student info
    const studentInfo = studentRecord
      ? {
          name: studentRecord.name,
          studentId: studentRecord.studentId,
          grade: studentRecord.grade,
          classRoom: studentRecord.classRoom,
          classSection: studentRecord.classSection?.name || null,
        }
      : {
          name: enrichedResults[0]?.studentName || '',
          studentId: studentId || '',
          grade: enrichedResults[0]?.grade || '',
          classRoom: null as string | null,
          classSection: null as string | null,
        };

    return NextResponse.json({
      student: studentInfo,
      summary: {
        totalExams,
        averageScore,
        highestScore,
        lowestScore,
        bestSubject: bestSubject?.subject || '-',
        overallGrade,
      },
      results: enrichedResults,
      subjectAnalysis,
      trendData,
    });
  } catch (error) {
    console.error('Student report error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء جلب تقرير الطالب' }, { status: 500 });
  }
}
