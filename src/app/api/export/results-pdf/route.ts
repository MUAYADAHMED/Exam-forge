import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { createResultsPDF, type ResultsPDFData } from '@/lib/pdf-builder';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { examId } = body;

    // Get school name from settings
    let schoolName = '\u0627\u0644\u0645\u062F\u0631\u0633\u0629 \u0627\u0644\u0646\u0645\u0648\u0630\u062C\u064A\u0629'; // المدرسة النموذجية
    try {
      const settings = await db.schoolSettings.findUnique({ where: { key: 'schoolName' } });
      if (settings?.value) schoolName = settings.value;
    } catch { /* ignore */ }

    // Fetch results, optionally filtered by examId
    // Note: Result doesn't have examId directly; we filter through the model relation
    const whereClause: Record<string, unknown> = {};
    if (examId) {
      whereClause.model = { examId };
    }

    const results = await db.result.findMany({
      where: whereClause,
      orderBy: { createdAt: 'desc' },
    });

    if (results.length === 0) {
      return NextResponse.json(
        { error: '\u0644\u0627 \u062A\u0648\u062C\u062F \u0646\u062A\u0627\u0626\u062C \u0644\u0644\u062A\u0635\u062F\u064A\u0631' }, // لا توجد نتائج للتصدير
        { status: 404 },
      );
    }

    // Get exam title if examId provided
    let examTitle: string | undefined;
    if (examId) {
      try {
        const exam = await db.exam.findUnique({ where: { id: examId } });
        examTitle = exam?.title || undefined;
      } catch { /* ignore */ }
    }

    const date = new Date().toLocaleDateString('ar-YE', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });

    const pdfData: ResultsPDFData = {
      schoolName,
      examTitle,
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

    // Generate filename
    const safeSchoolName = schoolName.replace(/[^a-zA-Z0-9\u0600-\u06FF]/g, '_');
    const safeExamTitle = examTitle ? `_${examTitle.replace(/[^a-zA-Z0-9\u0600-\u06FF]/g, '_')}` : '';
    const filename = `\u0646\u062A\u0627\u0626\u062C_${safeSchoolName}${safeExamTitle}.pdf`; // نتائج_

    return new NextResponse(pdfBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(filename)}`,
        'Content-Length': pdfBuffer.length.toString(),
      },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : '\u0641\u0634\u0644 \u0641\u064A \u0625\u0646\u0634\u0627\u0621 \u0645\u0644\u0641 PDF'; // فشل في إنشاء ملف PDF
    console.error('Results PDF export error:', error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
