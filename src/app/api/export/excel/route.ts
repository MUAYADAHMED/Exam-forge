import { db } from '@/lib/db';
import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    const { type } = await request.json();

    if (type === 'results') {
      return await exportResults();
    } else if (type === 'analysis') {
      return await exportAnalysis();
    } else if (type === 'questions-stats') {
      return await exportQuestionStats();
    }

    return NextResponse.json({ error: 'Invalid export type' }, { status: 400 });
  } catch (error: any) {
    console.error('Export Error:', error);
    return NextResponse.json({ error: error.message || 'Export failed' }, { status: 500 });
  }
}

async function exportResults() {
  const results = await db.result.findMany({
    orderBy: { createdAt: 'desc' },
  });

  const XLSX = await import('xlsx');
  const data = results.map((r, i) => ({
    '#': i + 1,
    'اسم الطالب': r.studentName || 'بدون اسم',
    'الدرجة': r.totalScore,
    'الدرجة العظمى': r.maxScore,
    'النسبة المئوية': r.percentage ? `${r.percentage.toFixed(1)}%` : '0%',
    'إجابات صحيحة': r.correctAnswers || 0,
    'إجابات خاطئة': r.wrongAnswers || 0,
    'بدون إجابة': r.unanswered || 0,
    'التاريخ': new Date(r.createdAt).toLocaleDateString('ar-YE'),
  }));

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(data);
  ws['!cols'] = [{ wch: 5 }, { wch: 25 }, { wch: 10 }, { wch: 12 }, { wch: 12 }, { wch: 14 }, { wch: 14 }, { wch: 12 }, { wch: 15 }];
  XLSX.utils.book_append_sheet(wb, ws, 'النتائج');

  const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
  return new NextResponse(buf, {
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': 'attachment; filename=results.xlsx',
    },
  });
}

async function exportAnalysis() {
  const results = await db.result.findMany({
    orderBy: { createdAt: 'desc' },
  });

  const allResults = results.map(r => r.percentage || 0);
  const avg = allResults.length > 0 ? allResults.reduce((a, b) => a + b, 0) / allResults.length : 0;
  const excellent = allResults.filter(p => p >= 90).length;
  const good = allResults.filter(p => p >= 75 && p < 90).length;
  const fair = allResults.filter(p => p >= 60 && p < 75).length;
  const poor = allResults.filter(p => p < 60).length;

  const XLSX = await import('xlsx');
  const wb = XLSX.utils.book_new();

  const summaryData = [
    { 'المؤشر': 'إجمالي الطلاب', 'القيمة': results.length },
    { 'المؤشر': 'متوسط الأداء', 'القيمة': `${avg.toFixed(1)}%` },
    { 'المؤشر': 'ممتاز (90%+)', 'القيمة': excellent },
    { 'المؤشر': 'جيد جداً (75-89%)', 'القيمة': good },
    { 'المؤشر': 'جيد (60-74%)', 'القيمة': fair },
    { 'المؤشر': 'ضعيف (<60%)', 'القيمة': poor },
  ];
  const ws1 = XLSX.utils.json_to_sheet(summaryData);
  ws1['!cols'] = [{ wch: 25 }, { wch: 15 }];
  XLSX.utils.book_append_sheet(wb, ws1, 'ملخص التحليل');

  const detailData = results.map((r, i) => ({
    '#': i + 1,
    'اسم الطالب': r.studentName || 'بدون اسم',
    'النسبة': r.percentage ? `${r.percentage.toFixed(1)}%` : '0%',
    'التقدير': getGradeLabel(r.percentage || 0),
    'صحيحة': r.correctAnswers || 0,
    'خاطئة': r.wrongAnswers || 0,
    'بدون إجابة': r.unanswered || 0,
  }));
  const ws2 = XLSX.utils.json_to_sheet(detailData);
  ws2['!cols'] = [{ wch: 5 }, { wch: 25 }, { wch: 12 }, { wch: 12 }, { wch: 10 }, { wch: 10 }, { wch: 12 }];
  XLSX.utils.book_append_sheet(wb, ws2, 'التفاصيل');

  const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
  return new NextResponse(buf, {
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': 'attachment; filename=analysis.xlsx',
    },
  });
}

async function exportQuestionStats() {
  const results = await db.result.findMany({
    include: { model: { include: { questions: true, exam: true } } },
    orderBy: { createdAt: 'desc' },
  });

  const questionStatsMap: Record<string, {
    questionText: string;
    type: string;
    topic: string;
    difficulty: string;
    correctCount: number;
    wrongCount: number;
    totalCount: number;
    examTitle: string;
  }> = {};

  for (const result of results) {
    if (!result.answers || !result.model) continue;
    try {
      const answers = JSON.parse(result.answers as string);
      const questions = result.model.questions.sort((a, b) => a.questionOrder - b.questionOrder);

      for (let i = 0; i < questions.length; i++) {
        const q = questions[i];
        const key = q.id;
        const studentAnswer = answers[i];

        if (!questionStatsMap[key]) {
          questionStatsMap[key] = {
            questionText: q.questionText,
            type: q.type === 'true_false' ? 'صح/خطأ' : 'اختيار متعدد',
            topic: q.topic || '-',
            difficulty: q.difficulty || '-',
            correctCount: 0,
            wrongCount: 0,
            totalCount: 0,
            examTitle: result.model.exam?.title || '-',
          };
        }
        questionStatsMap[key].totalCount++;
        if (studentAnswer === q.correctAnswer || studentAnswer === String(q.correctAnswer)) {
          questionStatsMap[key].correctCount++;
        } else if (studentAnswer !== null && studentAnswer !== undefined && studentAnswer !== '') {
          questionStatsMap[key].wrongCount++;
        }
      }
    } catch {
      // skip
    }
  }

  const stats = Object.values(questionStatsMap).map(s => ({
    'نص السؤال': s.questionText.substring(0, 100),
    'نوع السؤال': s.type,
    'الموضوع': s.topic,
    'الصعوبة': s.difficulty === 'easy' ? 'سهل' : s.difficulty === 'medium' ? 'متوسط' : s.difficulty === 'hard' ? 'صعب' : '-',
    'عدد المجاميع': s.totalCount,
    'عدد الصحيحة': s.correctCount,
    'عدد الخاطئة': s.wrongCount,
    'نسبة الصواب': s.totalCount > 0 ? `${((s.correctCount / s.totalCount) * 100).toFixed(1)}%` : '0%',
    'نسبة الخطأ': s.totalCount > 0 ? `${((s.wrongCount / s.totalCount) * 100).toFixed(1)}%` : '0%',
    'الاختبار': s.examTitle,
  }));

  const XLSX = await import('xlsx');
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(stats);
  ws['!cols'] = [{ wch: 40 }, { wch: 14 }, { wch: 15 }, { wch: 10 }, { wch: 12 }, { wch: 12 }, { wch: 12 }, { wch: 12 }, { wch: 12 }, { wch: 20 }];
  XLSX.utils.book_append_sheet(wb, ws, 'إحصائيات الأسئلة');

  const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
  return new NextResponse(buf, {
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': 'attachment; filename=question-stats.xlsx',
    },
  });
}

function getGradeLabel(p: number): string {
  if (p >= 90) return 'ممتاز';
  if (p >= 75) return 'جيد جداً';
  if (p >= 60) return 'جيد';
  return 'ضعيف';
}
