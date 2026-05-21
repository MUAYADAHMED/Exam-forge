import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { createAnalysisPDF, type AnalysisPDFData } from '@/lib/pdf-builder';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    // Get school name from settings
    let schoolName = 'المدرسة النموذجية';
    try {
      const settings = await db.schoolSettings.findUnique({ where: { key: 'schoolName' } });
      if (settings?.value) schoolName = settings.value;
    } catch { /* ignore */ }

    // Fetch all results for analysis
    const results = await db.result.findMany({
      orderBy: { createdAt: 'desc' },
    });

    if (results.length === 0) {
      return NextResponse.json(
        { error: 'لا توجد بيانات كافية للتحليل' },
        { status: 404 },
      );
    }

    // Calculate statistics
    const percentages = results.map((r) => r.percentage || 0);
    const totalStudents = percentages.length;
    const average = totalStudents > 0
      ? Math.round((percentages.reduce((a, b) => a + b, 0) / totalStudents) * 10) / 10
      : 0;
    const excellent = percentages.filter((p) => p >= 90).length;
    const veryGood = percentages.filter((p) => p >= 80 && p < 90).length;
    const good = percentages.filter((p) => p >= 70 && p < 80).length;
    const fair = percentages.filter((p) => p >= 60 && p < 70).length;
    const poor = percentages.filter((p) => p < 60).length;

    // Generate recommendations
    const recommendations: string[] = [];
    recommendations.push(`إجمالي النتائج: ${totalStudents} نتيجة بمتوسط عام ${average}%`);
    if (poor > 0) {
      recommendations.push(`${poor} طالب بحاجة لدعم إضافي (أقل من 60%) - يُنصح بعقد حصص تقوية`);
    }
    if (average < 60) {
      recommendations.push(`المتوسط العام منخفض (${average}%) - يُنصح بمراجعة مستوى صعوبة الأسئلة وتحسين أساليب التدريس`);
    } else if (average < 70) {
      recommendations.push(`المتوسط العام أقل من المطلوب (${average}%) - يُنصح بالتركيز على نقاط الضعف الرئيسية`);
    }
    if (excellent > totalStudents * 0.3) {
      recommendations.push(`${((excellent / totalStudents) * 100).toFixed(1)}% من الطلاب حصلوا على تقدير ممتاز - مستوى أداء مميز`);
    }
    recommendations.push('يُنصح بمراجعة أسئلة الفهم التي حصلت على أعلى نسبة خطأ');
    recommendations.push('عقد حصص تقوية للمواضيع ذات الأداء المنخفض');
    if (fair > 0) {
      recommendations.push(`${fair} طالب بتحصيل جيد - يمكن تحسين أدائهم بتركيز بسيط على نقاط الضعف`);
    }

    const date = new Date().toLocaleDateString('ar-YE', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });

    const pdfData: AnalysisPDFData = {
      schoolName,
      examTitle: body.examTitle || undefined,
      date,
      stats: {
        average,
        totalStudents,
        excellent,
        veryGood,
        good,
        fair,
        poor,
      },
      recommendations,
    };

    const pdfBuffer = await createAnalysisPDF(pdfData);

    // Generate filename
    const safeSchoolName = schoolName.replace(/[^a-zA-Z0-9\u0600-\u06FF]/g, '_');
    const filename = `تحليل_الفجوات_${safeSchoolName}.pdf`;

    return new NextResponse(pdfBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(filename)}`,
        'Content-Length': pdfBuffer.length.toString(),
      },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'فشل في إنشاء ملف PDF';
    console.error('Analysis PDF export error:', error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
