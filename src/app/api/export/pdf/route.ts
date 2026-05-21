import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { createResultsPDF, createAnalysisPDF, createExamPaperPDF, type ResultsPDFData, type AnalysisPDFData, type ExamPaperPDFData } from '@/lib/pdf-builder';

export async function POST(request: Request) {
  try {
    const { type, examId } = await request.json();

    if (type === 'results') {
      return await exportResultsPDF();
    } else if (type === 'analysis') {
      return await exportAnalysisPDF();
    } else if (type === 'exam-paper') {
      return await exportExamPaperPDF(examId);
    }

    return NextResponse.json({ error: 'Invalid type' }, { status: 400 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

async function exportResultsPDF() {
  const results = await db.result.findMany({ orderBy: { createdAt: 'desc' } });

  // Get school name from settings
  let schoolName = '\u0627\u0644\u0645\u062F\u0631\u0633\u0629 \u0627\u0644\u0646\u0645\u0648\u0630\u062C\u064A\u0629'; // المدرسة النموذجية
  try {
    const settings = await db.schoolSettings.findUnique({ where: { key: 'schoolName' } });
    if (settings) schoolName = settings.value;
  } catch { /* ignore */ }

  const date = new Date().toLocaleDateString('ar-YE', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const pdfData: ResultsPDFData = {
    schoolName,
    date,
    results: results.map((r) => ({
      studentName: r.studentName || undefined,
      totalScore: r.totalScore,
      maxScore: r.maxScore,
      percentage: r.percentage ?? undefined,
      correctAnswers: r.correctAnswers ?? undefined,
      wrongAnswers: r.wrongAnswers ?? undefined,
      unanswered: r.unanswered ?? undefined,
    })),
  };

  const pdfBuffer = await createResultsPDF(pdfData);
  const filename = '\u0646\u062A\u0627\u0626\u062C_\u0627\u0644\u0637\u0644\u0627\u0628.pdf'; // نتائج_الطلاب.pdf

  return new NextResponse(pdfBuffer, {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(filename)}`,
      'Content-Length': pdfBuffer.length.toString(),
    },
  });
}

async function exportAnalysisPDF() {
  const results = await db.result.findMany({ orderBy: { createdAt: 'desc' } });

  let schoolName = '\u0627\u0644\u0645\u062F\u0631\u0633\u0629 \u0627\u0644\u0646\u0645\u0648\u0630\u062C\u064A\u0629'; // المدرسة النموذجية
  try {
    const settings = await db.schoolSettings.findUnique({ where: { key: 'schoolName' } });
    if (settings) schoolName = settings.value;
  } catch { /* ignore */ }

  const allPerc = results.map(r => r.percentage || 0);
  const totalStudents = allPerc.length;
  const average = totalStudents > 0
    ? Math.round((allPerc.reduce((a, b) => a + b, 0) / totalStudents) * 10) / 10
    : 0;
  const excellent = allPerc.filter(p => p >= 90).length;
  const good = allPerc.filter(p => p >= 75 && p < 90).length;
  const fair = allPerc.filter(p => p >= 60 && p < 75).length;
  const poor = allPerc.filter(p => p < 60).length;

  // Generate recommendations
  const recommendations: string[] = [];
  recommendations.push(`\u0625\u062C\u0645\u0627\u0644\u064A \u0627\u0644\u0646\u062A\u0627\u0626\u062C: ${totalStudents} \u0646\u062A\u064A\u062C\u0629 \u0628\u0645\u062A\u0648\u0633\u0637 \u0639\u0627\u0645 ${average}%`); // إجمالي النتائج
  if (poor > 0) {
    recommendations.push(`${poor} \u0637\u0627\u0644\u0628 \u0628\u062D\u0627\u062C\u0629 \u0644\u062F\u0639\u0645 \u0625\u0636\u0627\u0641\u064A (\u0623\u0642\u0644 \u0645\u0646 60%) - \u064A\u064F\u0646\u0635\u062D \u0628\u0639\u0642\u062F \u062D\u0635\u0635 \u062A\u0642\u0648\u064A\u0629`); // طالب بحاجة لدعم إضافي
  }
  if (average < 60) {
    recommendations.push(`\u0627\u0644\u0645\u062A\u0648\u0633\u0637 \u0627\u0644\u0639\u0627\u0645 \u0645\u0646\u062E\u0641\u0636 (${average}%) - \u064A\u064F\u0646\u0635\u062D \u0628\u0645\u0631\u0627\u062C\u0639\u0629 \u0645\u0633\u062A\u0648\u0649 \u0635\u0639\u0648\u0628\u0629 \u0627\u0644\u0623\u0633\u0626\u0644\u0629 \u0648\u062A\u062D\u0633\u064A\u0646 \u0623\u0633\u0627\u0644\u064A\u0628 \u0627\u0644\u062A\u062F\u0631\u064A\u0633`);
  } else if (average < 70) {
    recommendations.push(`\u0627\u0644\u0645\u062A\u0648\u0633\u0637 \u0627\u0644\u0639\u0627\u0645 \u0623\u0642\u0644 \u0645\u0646 \u0627\u0644\u0645\u0637\u0644\u0648\u0628 (${average}%) - \u064A\u064F\u0646\u0635\u062D \u0628\u0627\u0644\u062A\u0631\u0643\u064A\u0632 \u0639\u0644\u0649 \u0646\u0642\u0627\u0637 \u0627\u0644\u0636\u0639\u0641 \u0627\u0644\u0631\u0626\u064A\u0633\u064A\u0629`);
  }
  if (excellent > totalStudents * 0.3) {
    recommendations.push(`${((excellent / totalStudents) * 100).toFixed(1)}% \u0645\u0646 \u0627\u0644\u0637\u0644\u0627\u0628 \u062D\u0635\u0644\u0648\u0627 \u0639\u0644\u0649 \u062A\u0642\u062F\u064A\u0631 \u0645\u0645\u062A\u0627\u0632 - \u0645\u0633\u062A\u0648\u0649 \u0623\u062F\u0627\u0621 \u0645\u0645\u064A\u0632`);
  }
  recommendations.push('\u064A\u064F\u0646\u0635\u062D \u0628\u0645\u0631\u0627\u062C\u0639\u0629 \u0623\u0633\u0626\u0644\u0629 \u0627\u0644\u0641\u0647\u0645 \u0627\u0644\u062A\u064A \u062D\u0635\u0644\u062A \u0639\u0644\u0649 \u0623\u0639\u0644\u0649 \u0646\u0633\u0628\u0629 \u062E\u0637\u0623'); // يُنصح بمراجعة أسئلة الفهم
  recommendations.push('\u0639\u0642\u062F \u062D\u0635\u0635 \u062A\u0642\u0648\u064A\u0629 \u0644\u0644\u0645\u0648\u0627\u0636\u064A\u0639 \u0630\u0627\u062A \u0627\u0644\u0623\u062F\u0627\u0621 \u0627\u0644\u0645\u0646\u062E\u0641\u0636'); // عقد حصص تقوية
  if (fair > 0) {
    recommendations.push(`${fair} \u0637\u0627\u0644\u0628 \u0628\u062A\u062D\u0635\u064A\u0644 \u062C\u064A\u062F - \u064A\u0645\u0643\u0646 \u062A\u062D\u0633\u064A\u0646 \u0623\u062F\u0627\u0626\u0647\u0645 \u0628\u062A\u0631\u0643\u064A\u0632 \u0628\u0633\u064A\u0637 \u0639\u0644\u0649 \u0646\u0642\u0627\u0637 \u0627\u0644\u0636\u0639\u0641`);
  }

  const date = new Date().toLocaleDateString('ar-YE', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const pdfData: AnalysisPDFData = {
    schoolName,
    date,
    stats: {
      average,
      totalStudents,
      excellent,
      good,
      fair,
      poor,
    },
    recommendations,
  };

  const pdfBuffer = await createAnalysisPDF(pdfData);
  const filename = '\u062A\u062D\u0644\u064A\u0644_\u0627\u0644\u0641\u062C\u0648\u0627\u062A.pdf'; // تحليل_الفجوات.pdf

  return new NextResponse(pdfBuffer, {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(filename)}`,
      'Content-Length': pdfBuffer.length.toString(),
    },
  });
}

async function exportExamPaperPDF(examId: string) {
  if (!examId) {
    return NextResponse.json({ error: '\u0645\u0639\u0631\u0641 \u0627\u0644\u0627\u062E\u062A\u0628\u0627\u0631 \u0645\u0637\u0644\u0648\u0628' }, { status: 400 }); // معرف الاختبار مطلوب
  }

  const exam = await db.exam.findUnique({
    where: { id: examId },
    include: {
      models: {
        include: {
          questions: { orderBy: { questionOrder: 'asc' } },
        },
      },
    },
  });

  if (!exam) {
    return NextResponse.json({ error: '\u0627\u0644\u0627\u062E\u062A\u0628\u0627\u0631 \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F' }, { status: 404 }); // الاختبار غير موجود
  }

  let schoolName = exam.schoolName || '\u0627\u0644\u0645\u062F\u0631\u0633\u0629 \u0627\u0644\u0646\u0645\u0648\u0630\u062C\u064A\u0629'; // المدرسة النموذجية
  try {
    const settings = await db.schoolSettings.findUnique({ where: { key: 'schoolName' } });
    if (settings) schoolName = settings.value;
  } catch { /* ignore */ }

  const date = new Date().toLocaleDateString('ar-YE', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const models = exam.models.map((model) => ({
    name: model.name,
    code: model.modelCode || undefined,
    studentName: model.studentName || undefined,
    seatNumber: model.seatNumber || undefined,
    questions: model.questions.map((q) => ({
      questionText: q.questionText,
      type: q.type,
      choices: q.choices || undefined,
      correctAnswer: q.correctAnswer,
    })),
  }));

  const pdfData: ExamPaperPDFData = {
    schoolName,
    examTitle: exam.title,
    date,
    models,
  };

  const pdfBuffer = await createExamPaperPDF(pdfData);
  const filename = `${exam.title}_\u0648\u0631\u0642\u0629_\u0627\u0644\u0623\u0633\u0626\u0644\u0629.pdf`; // ورقة_الأسئلة

  return new NextResponse(pdfBuffer, {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(filename)}`,
      'Content-Length': pdfBuffer.length.toString(),
    },
  });
}
