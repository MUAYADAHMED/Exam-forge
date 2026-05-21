import { db } from '@/lib/db';
import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { examId, modelId, studentName, totalScore, maxScore, correctAnswers, wrongAnswers, unanswered, answers } = body;

    const percentage = maxScore > 0 ? (totalScore / maxScore) * 100 : 0;

    // Create answer sheet
    const sheet = await db.answerSheet.create({
      data: {
        examId,
        modelId,
        studentName: studentName || null,
        status: 'completed',
      },
    });

    // Create result
    const result = await db.result.create({
      data: {
        sheetId: sheet.id,
        modelId,
        studentName: studentName || null,
        totalScore,
        maxScore,
        percentage: Math.round(percentage * 100) / 100,
        correctAnswers: correctAnswers || 0,
        wrongAnswers: wrongAnswers || 0,
        unanswered: unanswered || 0,
        answers: answers ? JSON.stringify(answers) : null,
      },
    });

    return NextResponse.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
