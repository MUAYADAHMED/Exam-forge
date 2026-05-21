import { db } from '@/lib/db';
import { NextResponse } from 'next/server';

export async function GET() {
  try {
    const results = await db.result.findMany({
      include: {
        model: {
          include: {
            questions: true,
            exam: { include: { bank: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    // Build question stats
    const questionStatsMap: Record<string, {
      id: string;
      questionText: string;
      type: string;
      topic: string;
      difficulty: string;
      subject: string;
      correctCount: number;
      wrongCount: number;
      unansweredCount: number;
      totalCount: number;
      examTitle: string;
      correctAnswer: string;
    }> = {};

    for (const result of results) {
      if (!result.answers || !result.model) continue;
      try {
        const answers = JSON.parse(result.answers as string);
        const questions = result.model.questions.sort((a, b) => a.questionOrder - b.questionOrder);
        const subject = result.model.exam?.bank?.subject || '-';

        for (let i = 0; i < questions.length; i++) {
          const q = questions[i];
          const key = `${result.modelId}-${q.id}`;
          const studentAnswer = answers[i];

          if (!questionStatsMap[key]) {
            questionStatsMap[key] = {
              id: q.id,
              questionText: q.questionText,
              type: q.type === 'true_false' ? 'true_false' : 'multiple_choice',
              topic: q.topic || '-',
              difficulty: q.difficulty || '-',
              subject,
              correctCount: 0,
              wrongCount: 0,
              unansweredCount: 0,
              totalCount: 0,
              examTitle: result.model.exam?.title || '-',
              correctAnswer: q.correctAnswer,
            };
          }
          questionStatsMap[key].totalCount++;
          if (studentAnswer === null || studentAnswer === undefined || studentAnswer === '') {
            questionStatsMap[key].unansweredCount++;
          } else if (studentAnswer === q.correctAnswer || studentAnswer === String(q.correctAnswer)) {
            questionStatsMap[key].correctCount++;
          } else {
            questionStatsMap[key].wrongCount++;
          }
        }
      } catch {
        // skip
      }
    }

    const stats = Object.values(questionStatsMap)
      .sort((a, b) => {
        const rateA = a.totalCount > 0 ? a.correctCount / a.totalCount : 0;
        const rateB = b.totalCount > 0 ? b.correctCount / b.totalCount : 0;
        return rateA - rateB; // Most wrong first
      });

    // Summary
    const easyQuestions = stats.filter(s => s.difficulty === 'easy');
    const mediumQuestions = stats.filter(s => s.difficulty === 'medium');
    const hardQuestions = stats.filter(s => s.difficulty === 'hard');

    const avgCorrectRate = stats.length > 0
      ? stats.reduce((a, s) => a + (s.totalCount > 0 ? s.correctCount / s.totalCount : 0), 0) / stats.length * 100
      : 0;

    const mostCorrect = [...stats].sort((a, b) => {
      const rateA = a.totalCount > 0 ? a.correctCount / a.totalCount : 0;
      const rateB = b.totalCount > 0 ? b.correctCount / b.totalCount : 0;
      return rateB - rateA;
    }).slice(0, 10);

    const mostWrong = [...stats].sort((a, b) => {
      const rateA = a.totalCount > 0 ? a.wrongCount / a.totalCount : 0;
      const rateB = b.totalCount > 0 ? b.wrongCount / b.totalCount : 0;
      return rateB - rateA;
    }).slice(0, 10);

    // Extract unique subjects for filtering
    const subjects = [...new Set(stats.map(s => s.subject).filter(s => s && s !== '-'))].sort();

    // Enrich stats with computed rates
    const enrichedStats = stats.map(s => {
      const correctRate = s.totalCount > 0 ? Math.round((s.correctCount / s.totalCount) * 1000) / 10 : 0;
      const wrongRate = s.totalCount > 0 ? Math.round((s.wrongCount / s.totalCount) * 1000) / 10 : 0;
      const unansweredRate = s.totalCount > 0 ? Math.round((s.unansweredCount / s.totalCount) * 1000) / 10 : 0;
      return { ...s, correctRate, wrongRate, unansweredRate };
    });

    return NextResponse.json({
      summary: {
        totalQuestions: stats.length,
        avgCorrectRate: Math.round(avgCorrectRate * 10) / 10,
        easyAvg: easyQuestions.length > 0
          ? Math.round(easyQuestions.reduce((a, s) => a + (s.totalCount > 0 ? s.correctCount / s.totalCount : 0), 0) / easyQuestions.length * 100 * 10) / 10
          : 0,
        mediumAvg: mediumQuestions.length > 0
          ? Math.round(mediumQuestions.reduce((a, s) => a + (s.totalCount > 0 ? s.correctCount / s.totalCount : 0), 0) / mediumQuestions.length * 100 * 10) / 10
          : 0,
        hardAvg: hardQuestions.length > 0
          ? Math.round(hardQuestions.reduce((a, s) => a + (s.totalCount > 0 ? s.correctCount / s.totalCount : 0), 0) / hardQuestions.length * 100 * 10) / 10
          : 0,
        totalResults: results.length,
        subjects,
      },
      mostCorrect,
      mostWrong,
      allStats: enrichedStats,
    });
  } catch (error: any) {
    console.error('Question Stats Error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
