import { db } from '@/lib/db';
import { NextResponse } from 'next/server';

interface EssayGradeResult {
  score: number;
  feedback: string;
  strengths: string;
  improvements: string;
}

function parseAIResponse(text: string): EssayGradeResult {
  // Try to extract JSON from the AI response
  // AI might wrap in markdown code blocks or have extra text
  let cleaned = text.trim();

  // Remove markdown code block wrappers
  const codeBlockMatch = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (codeBlockMatch) {
    cleaned = codeBlockMatch[1].trim();
  }

  // Try to find JSON object in the response
  const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
  if (jsonMatch) {
    cleaned = jsonMatch[0];
  }

  try {
    const parsed = JSON.parse(cleaned);
    return {
      score: typeof parsed.score === 'number' ? Math.round(parsed.score * 100) / 100 : 0,
      feedback: String(parsed.feedback || ''),
      strengths: String(parsed.strengths || ''),
      improvements: String(parsed.improvements || ''),
    };
  } catch {
    // Try a more aggressive JSON extraction
    try {
      // Find first { and last }
      const start = cleaned.indexOf('{');
      const end = cleaned.lastIndexOf('}');
      if (start !== -1 && end !== -1 && end > start) {
        const extracted = cleaned.substring(start, end + 1);
        const parsed = JSON.parse(extracted);
        return {
          score: typeof parsed.score === 'number' ? Math.round(parsed.score * 100) / 100 : 0,
          feedback: String(parsed.feedback || ''),
          strengths: String(parsed.strengths || ''),
          improvements: String(parsed.improvements || ''),
        };
      }
    } catch {}

    // If all parsing fails, return a default
    return {
      score: 0,
      feedback: 'لم يتمكن النظام من تحليل تقييم الذكاء الاصطناعي',
      strengths: '',
      improvements: '',
    };
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { modelId, essayAnswers, studentName } = body;

    if (!modelId) {
      return NextResponse.json({ error: 'معرف النموذج مطلوب' }, { status: 400 });
    }

    if (!essayAnswers || typeof essayAnswers !== 'object' || Object.keys(essayAnswers).length === 0) {
      return NextResponse.json({ error: 'الإجابات المقالية مطلوبة' }, { status: 400 });
    }

    // Fetch the exam model with all essay questions
    const model = await db.examModel.findUnique({
      where: { id: modelId },
      include: {
        exam: true,
        questions: {
          where: { type: 'essay' },
          orderBy: { questionOrder: 'asc' },
        },
      },
    });

    if (!model) {
      return NextResponse.json({ error: 'النموذج غير موجود' }, { status: 404 });
    }

    if (!model.questions.length) {
      return NextResponse.json({ error: 'لا يوجد أسئلة مقالية في هذا النموذج' }, { status: 400 });
    }

    // Initialize AI SDK
    const ZAI = (await import('z-ai-web-dev-sdk')).default;
    const zai = await ZAI.create();

    const scores: Record<string, number> = {};
    const details: Array<{
      questionOrder: number;
      questionText: string;
      studentAnswer: string;
      maxScore: number;
      score: number;
      feedback: string;
      strengths: string;
      improvements: string;
    }> = [];

    let totalEssayScore = 0;
    let maxEssayScore = 0;

    // Grade each essay question
    for (let i = 0; i < model.questions.length; i++) {
      const question = model.questions[i];
      const order = question.questionOrder;
      const studentAnswer = essayAnswers[String(order)] || '';
      const rubric = question.rubric ? JSON.stringify(question.rubric) : '';
      const maxScore = question.maxScore || 5;

      maxEssayScore += maxScore;

      if (!studentAnswer.trim()) {
        // Empty answer - give 0
        scores[String(order)] = 0;
        details.push({
          questionOrder: order,
          questionText: question.questionText,
          studentAnswer: '',
          maxScore,
          score: 0,
          feedback: 'لم يتم تقديم إجابة',
          strengths: '',
          improvements: 'يرجى كتابة إجابة',
        });
        continue;
      }

      const rubricText = rubric && rubric !== '""' ? rubric : 'الإجابة الشاملة والدقيقة';

      const prompt = `أنت مصحح اختبارات خبير. قيّم إجابة الطالب على السؤال التالي.

السؤال: ${question.questionText}

معايير التقييم: ${rubricText}
الدرجة العظمى: ${maxScore} نقاط

إجابة الطالب:
${studentAnswer}

قيّم الإجابة وأعطِ:
1. الدرجة (من ${maxScore})
2. ملاحظات قصيرة بالعربية
3. نقاط القوة
4. نقاط التحسين

أجب بصيغة JSON فقط بدون أي نص إضافي:
{"score": number, "feedback": string, "strengths": string, "improvements": string}`;

      try {
        const completion = await zai.chat.completions.create({
          messages: [
            { role: 'system', content: 'أنت مصحح اختبارات خبير. أجب دائماً بصيغة JSON صحيحة فقط بدون أي نص إضافي أو markdown.' },
            { role: 'user', content: prompt },
          ],
          temperature: 0.3,
          max_tokens: 1000,
        });

        const aiText = completion.choices[0]?.message?.content || '';
        const parsed = parseAIResponse(aiText);

        // Clamp score between 0 and maxScore
        const clampedScore = Math.min(Math.max(parsed.score, 0), maxScore);
        scores[String(order)] = clampedScore;
        totalEssayScore += clampedScore;

        details.push({
          questionOrder: order,
          questionText: question.questionText,
          studentAnswer,
          maxScore,
          score: clampedScore,
          feedback: parsed.feedback,
          strengths: parsed.strengths,
          improvements: parsed.improvements,
        });
      } catch (aiError) {
        console.error(`AI grading error for question ${order}:`, aiError);
        // If AI fails, give 0 and note the error
        scores[String(order)] = 0;
        details.push({
          questionOrder: order,
          questionText: question.questionText,
          studentAnswer,
          maxScore,
          score: 0,
          feedback: 'حدث خطأ أثناء التصحيح بالذكاء الاصطناعي',
          strengths: '',
          improvements: 'يرجى إعادة التصحيح يدوياً',
        });
      }
    }

    // Create or update AnswerSheet with essay data
    // Check if there's already an answer sheet for this model
    let sheet = await db.answerSheet.findFirst({
      where: { modelId },
      orderBy: { createdAt: 'desc' },
    });

    if (sheet) {
      // Update existing sheet
      sheet = await db.answerSheet.update({
        where: { id: sheet.id },
        data: {
          essayAnswers: JSON.stringify(essayAnswers),
          essayScores: JSON.stringify(scores),
          studentName: studentName || sheet.studentName,
        },
      });
    } else {
      // Create new sheet
      sheet = await db.answerSheet.create({
        data: {
          examId: model.examId,
          modelId: model.id,
          studentName: studentName || null,
          status: 'completed',
          essayAnswers: JSON.stringify(essayAnswers),
          essayScores: JSON.stringify(scores),
        },
      });
    }

    // Check if there's already a Result for this sheet
    let result = await db.result.findFirst({
      where: { sheetId: sheet.id },
    });

    // Get existing objective score if any
    const existingObjectiveScore = result ? result.totalScore : 0;
    const existingObjectiveMax = result ? result.maxScore : 0;
    const existingCorrect = result?.correctAnswers || 0;
    const existingWrong = result?.wrongAnswers || 0;
    const existingUnanswered = result?.unanswered || 0;

    // Calculate combined score
    const combinedTotal = existingObjectiveScore + totalEssayScore;
    const combinedMax = existingObjectiveMax + maxEssayScore;
    const combinedPercentage = combinedMax > 0 ? (combinedTotal / combinedMax) * 100 : 0;

    // Determine grade label
    let gradeLabel: string | null = null;
    if (combinedPercentage >= 90) gradeLabel = 'ممتاز';
    else if (combinedPercentage >= 75) gradeLabel = 'جيد جداً';
    else if (combinedPercentage >= 60) gradeLabel = 'جيد';
    else if (combinedPercentage >= 50) gradeLabel = 'مقبول';
    else gradeLabel = 'ضعيف';

    if (result) {
      // Update existing result
      result = await db.result.update({
        where: { id: result.id },
        data: {
          totalScore: combinedTotal,
          maxScore: combinedMax,
          percentage: Math.round(combinedPercentage * 100) / 100,
          essayTotal: totalEssayScore,
          essayMax: maxEssayScore,
          gradeLabel,
        },
      });
    } else {
      // Create new result
      result = await db.result.create({
        data: {
          sheetId: sheet.id,
          modelId: model.id,
          studentName: studentName || null,
          totalScore: combinedTotal,
          maxScore: combinedMax,
          percentage: Math.round(combinedPercentage * 100) / 100,
          essayTotal: totalEssayScore,
          essayMax: maxEssayScore,
          gradeLabel,
          correctAnswers: existingCorrect,
          wrongAnswers: existingWrong,
          unanswered: existingUnanswered,
        },
      });
    }

    return NextResponse.json({
      success: true,
      scores,
      totalEssayScore: Math.round(totalEssayScore * 100) / 100,
      maxEssayScore: Math.round(maxEssayScore * 100) / 100,
      details,
      result: {
        id: result.id,
        totalScore: combinedTotal,
        maxScore: combinedMax,
        percentage: Math.round(combinedPercentage * 100) / 100,
        gradeLabel,
        essayTotal: totalEssayScore,
        essayMax: maxEssayScore,
        objectiveScore: existingObjectiveScore,
        objectiveMax: existingObjectiveMax,
      },
      sheetId: sheet.id,
    });
  } catch (error) {
    console.error('Essay grading error:', error);
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const modelId = searchParams.get('modelId');

    if (modelId) {
      // Check if there's already essay grading for this model
      const sheet = await db.answerSheet.findFirst({
        where: { modelId },
        orderBy: { createdAt: 'desc' },
      });

      if (sheet && sheet.essayScores) {
        try {
          const essayScores = JSON.parse(sheet.essayScores);
          const essayAnswers = sheet.essayAnswers ? JSON.parse(sheet.essayAnswers) : {};
          return NextResponse.json({
            hasGrading: true,
            essayScores,
            essayAnswers,
            sheetId: sheet.id,
          });
        } catch {
          // ignore parse error
        }
      }

      return NextResponse.json({ hasGrading: false });
    }

    // Return exams that have essay questions
    const examsWithEssays = await db.exam.findMany({
      where: { essayCount: { gt: 0 } },
      include: {
        bank: { select: { subject: true } },
        _count: { select: { models: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ exams: examsWithEssays });
  } catch (error) {
    console.error('Essay grade check error:', error);
    return NextResponse.json({ error: 'Failed to check grading status' }, { status: 500 });
  }
}
