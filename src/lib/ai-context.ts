import { db } from '@/lib/db';

// Simple in-memory cache for school context
let cachedContext: string | null = null;
let cachedAt: Date | null = null;
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

/**
 * Fetches all school data and formats it as an Arabic text context
 * for the AI assistant. Results are cached for 5 minutes.
 */
export async function getSchoolContext(): Promise<string> {
  // Return cached context if still valid
  if (cachedContext && cachedAt && Date.now() - cachedAt.getTime() < CACHE_TTL_MS) {
    return cachedContext;
  }

  try {
    // ===== 1. School Settings =====
    const settings = await db.schoolSettings.findMany();
    const schoolName = settings.find(s => s.key === 'schoolName')?.value || 'مدرسة النور';

    // ===== 2. Overall Statistics =====
    const [
      totalStudents,
      totalExams,
      totalResults,
      avgScoreResult,
      allResults,
      totalBanks,
      totalQuestions,
      totalModels,
    ] = await Promise.all([
      db.student.count(),
      db.exam.count(),
      db.result.count(),
      db.result.aggregate({ _avg: { percentage: true }, _max: { percentage: true }, _min: { percentage: true } }),
      db.result.findMany({
        select: { percentage: true, gradeLabel: true },
      }),
      db.questionBank.count(),
      db.question.count(),
      db.examModel.count(),
    ]);

    const avgScore = avgScoreResult._avg.percentage
      ? avgScoreResult._avg.percentage.toFixed(1)
      : '0';
    const maxScore = avgScoreResult._max.percentage
      ? avgScoreResult._max.percentage.toFixed(1)
      : '0';
    const minScore = avgScoreResult._min.percentage
      ? avgScoreResult._min.percentage.toFixed(1)
      : '0';

    // ===== 3. Student Performance Distribution =====
    const percentages = allResults.map(r => r.percentage || 0);
    const total = percentages.length || 1;

    const excellent = percentages.filter(p => p >= 90).length;
    const veryGood = percentages.filter(p => p >= 80 && p < 90).length;
    const good = percentages.filter(p => p >= 70 && p < 80).length;
    const pass = percentages.filter(p => p >= 60 && p < 70).length;
    const fail = percentages.filter(p => p < 60).length;

    const pct = (n: number) => ((n / total) * 100).toFixed(0);

    // ===== 4. Recent Exam Results (last 10 exams) =====
    const recentExams = await db.exam.findMany({
      take: 10,
      orderBy: { createdAt: 'desc' },
      include: {
        bank: true,
        models: {
          include: {
            results: {
              select: { percentage: true, totalScore: true, maxScore: true },
            },
          },
        },
      },
    });

    const examResultsLines: string[] = [];
    for (let i = 0; i < recentExams.length; i++) {
      const exam = recentExams[i];
      const allExamResults = exam.models.flatMap(m => m.results);
      const examTotal = allExamResults.length;
      if (examTotal === 0) {
        examResultsLines.push(
          `${i + 1}. ${exam.title} (${exam.bank?.subject || ''} - ${exam.bank?.grade || ''}): لا توجد نتائج بعد`
        );
        continue;
      }
      const examAvg = (
        allExamResults.reduce((s, r) => s + (r.percentage || 0), 0) / examTotal
      ).toFixed(1);
      const examMax = Math.max(...allExamResults.map(r => r.percentage || 0)).toFixed(1);
      const examMin = Math.min(...allExamResults.map(r => r.percentage || 0)).toFixed(1);
      const examPass = allExamResults.filter(r => (r.percentage || 0) >= 60).length;
      const examPassRate = ((examPass / examTotal) * 100).toFixed(0);
      examResultsLines.push(
        `${i + 1}. ${exam.title} (${exam.bank?.subject || ''} - ${exam.bank?.grade || ''}): ` +
        `متوسط ${examAvg}%, أعلى ${examMax}%, أدنى ${examMin}%, ` +
        `نسبة النجاح ${examPassRate}%, عدد الطلاب ${examTotal}`
      );
    }

    // ===== 5. Per-Subject Performance =====
    const banks = await db.questionBank.findMany({
      include: {
        exams: {
          include: {
            models: {
              include: {
                results: {
                  select: { percentage: true },
                },
              },
            },
          },
        },
      },
    });

    const subjectStats: { subject: string; grade: string; avg: number; count: number }[] = [];
    for (const bank of banks) {
      const results = bank.exams.flatMap(e => e.models.flatMap(m => m.results));
      if (results.length === 0) continue;
      const avg = results.reduce((s, r) => s + (r.percentage || 0), 0) / results.length;
      subjectStats.push({
        subject: bank.subject,
        grade: bank.grade || '',
        avg,
        count: results.length,
      });
    }

    // Sort by average ascending (worst first)
    subjectStats.sort((a, b) => a.avg - b.avg);

    const subjectLines = subjectStats.length > 0
      ? subjectStats.map(s =>
          `- ${s.subject} (${s.grade}): متوسط ${s.avg.toFixed(1)}%, عدد النتائج ${s.count}`
        ).join('\n')
      : 'لا توجد بيانات كافية';

    // ===== 6. Weak Topics (most wrong questions) =====
    // Find exam questions that appear in results with low correct rates
    const examQuestions = await db.examQuestion.findMany({
      include: {
        model: {
          include: {
            exam: {
              include: { bank: true },
            },
            results: true,
          },
        },
      },
    });

    // Group exam questions by topic + subject + grade for analysis
    const topicPerformance = new Map<string, { topic: string; subject: string; grade: string; total: number; examCount: number }>();

    for (const eq of examQuestions) {
      const modelResults = eq.model.results;
      if (modelResults.length === 0) continue;

      const topic = eq.topic || eq.questionText.substring(0, 60);
      const subject = eq.model.exam.bank?.subject || '';
      const grade = eq.model.exam.bank?.grade || '';

      // Estimate wrong count based on model results (conservative: use overall model average)
      // If a model's average is low, questions in it are likely problematic
      const key = `${topic}|||${subject}|||${grade}`;
      const existing = topicPerformance.get(key);
      if (existing) {
        existing.total += modelResults.length;
        existing.examCount += 1;
      } else {
        topicPerformance.set(key, { topic, subject, grade, total: modelResults.length, examCount: 1 });
      }
    }

    // Alternative approach: Find exam models with lowest average scores
    const modelPerformance = await db.examModel.findMany({
      include: {
        exam: { include: { bank: true } },
        results: { select: { percentage: true } },
      },
    });

    // Group by exam to find weakest exams
    const examPerformanceMap = new Map<string, {
      title: string;
      subject: string;
      grade: string;
      avgScore: number;
      studentCount: number;
      failCount: number;
    }>();

    for (const model of modelPerformance) {
      const results = model.results;
      if (results.length === 0) continue;
      const avg = results.reduce((s, r) => s + (r.percentage || 0), 0) / results.length;
      const fails = results.filter(r => (r.percentage || 0) < 60).length;
      const key = model.examId;
      const existing = examPerformanceMap.get(key);
      if (existing) {
        existing.studentCount += results.length;
        existing.failCount += fails;
      } else {
        examPerformanceMap.set(key, {
          title: model.exam.title,
          subject: model.exam.bank?.subject || '',
          grade: model.exam.bank?.grade || '',
          avgScore: avg,
          studentCount: results.length,
          failCount: fails,
        });
      }
    }

    // Sort by fail count (highest first)
    const weakExams = [...examPerformanceMap.values()]
      .sort((a, b) => b.failCount - a.failCount)
      .slice(0, 5);

    const weakLines = weakExams.length > 0
      ? weakExams.map(e => {
          const failRate = e.studentCount > 0 ? ((e.failCount / e.studentCount) * 100).toFixed(0) : '0';
          return `- ${e.title} (${e.subject} - ${e.grade}): متوسط ${e.avgScore.toFixed(1)}%, نسبة الرسوب ${failRate}% (${e.failCount} طالب من ${e.studentCount})`;
        }).join('\n')
      : 'لا توجد بيانات كافية';

    // ===== 7. Struggling Students (below 60%) =====
    const strugglingStudents = await db.result.findMany({
      where: { percentage: { lt: 60 } },
      select: {
        studentName: true,
        percentage: true,
        model: {
          select: {
            exam: {
              select: {
                title: true,
                bank: { select: { subject: true, grade: true } },
              },
            },
          },
        },
      },
      orderBy: { percentage: 'asc' },
      take: 10,
    });

    const strugglingLines = strugglingStudents.length > 0
      ? strugglingStudents.map(s =>
          `- ${s.studentName || 'طالب بدون اسم'} (${s.model?.exam?.bank?.subject || ''}): ${s.percentage?.toFixed(1)}% في ${s.model?.exam?.title || 'اختبار'}`
        ).join('\n')
      : 'لا يوجد طلاب متعثرين';

    // ===== 8. Class Section Comparison =====
    const classSections = await db.classSection.findMany({
      include: {
        students: {
          include: {
            // Note: Students don't have a direct result relation, so we check via answer sheets / results by name
          },
        },
      },
    });

    // Compare exam performance by model (since models can represent different classes)
    const classComparison = await db.examModel.findMany({
      where: { studentName: { not: null } },
      include: {
        results: { select: { percentage: true } },
        exam: {
          select: {
            title: true,
            bank: { select: { subject: true, grade: true } },
          },
        },
      },
      take: 20,
      orderBy: { createdAt: 'desc' },
    });

    // Group by exam and compute per-model stats
    const comparisonMap = new Map<string, Map<string, { name: string; avg: number; count: number }>>();
    for (const cm of classComparison) {
      if (cm.results.length === 0) continue;
      const avg = cm.results.reduce((s, r) => s + (r.percentage || 0), 0) / cm.results.length;
      const examKey = cm.examId;
      if (!comparisonMap.has(examKey)) {
        comparisonMap.set(examKey, new Map());
      }
      const examMap = comparisonMap.get(examKey)!;
      const name = cm.name || cm.studentName || `نموذج ${cm.modelNumber || '?'}`;
      examMap.set(name, { name, avg, count: cm.results.length });
    }

    const comparisonLines: string[] = [];
    for (const [examId, models] of comparisonMap) {
      if (models.size < 2) continue;
      const sortedModels = [...models.values()].sort((a, b) => b.avg - a.avg);
      const best = sortedModels[0];
      const worst = sortedModels[sortedModels.length - 1];
      const examTitle = classComparison.find(c => c.examId === examId)?.exam?.title || 'اختبار';
      comparisonLines.push(
        `- ${examTitle}: ` +
        `الأفضل: ${best.name} (${best.avg.toFixed(1)}%), ` +
        `يحتاج دعم: ${worst.name} (${worst.avg.toFixed(1)}%)`
      );
    }

    // ===== 9. Recent Grading Activity =====
    const recentResults = await db.result.findMany({
      orderBy: { createdAt: 'desc' },
      take: 5,
      select: {
        studentName: true,
        percentage: true,
        gradeLabel: true,
        createdAt: true,
        model: {
          select: {
            exam: { select: { title: true, bank: { select: { subject: true } } } },
          },
        },
      },
    });

    const gradingLines = recentResults.length > 0
      ? recentResults.map(r => {
          const date = r.createdAt.toLocaleDateString('ar-SA');
          return `- ${r.studentName || 'طالب'}: ${(r.percentage || 0).toFixed(1)}% (${r.gradeLabel || ''}) في ${r.model?.exam?.title || 'اختبار'} - ${date}`;
        }).join('\n')
      : 'لا يوجد نشاط تصحيح حديث';

    // ===== Format everything as Arabic text =====
    const context = `=== بيانات مدرسة: ${schoolName} ===

=== الإحصائيات العامة ===
عدد الطلاب: ${totalStudents}
عدد الاختبارات: ${totalExams}
عدد النماذج: ${totalModels}
عدد بنوك الأسئلة: ${totalBanks}
عدد الأسئلة: ${totalQuestions}
عدد النتائج المسجلة: ${totalResults}
متوسط الدرجات العامة: ${avgScore}%
أعلى درجة: ${maxScore}%
أدنى درجة: ${minScore}%

=== التوزيع التقديري للطلاب ===
ممتاز (90%+): ${excellent} طالب (${pct(excellent)}%)
جيد جداً (80-89%): ${veryGood} طالب (${pct(veryGood)}%)
جيد (70-79%): ${good} طالب (${pct(good)}%)
مقبول (60-69%): ${pass} طالب (${pct(pass)}%)
راسب (أقل من 60%): ${fail} طالب (${pct(fail)}%)
إجمالي النتائج المحللة: ${allResults.length}

=== نتائج آخر الاختبارات ===
${examResultsLines.length > 0 ? examResultsLines.join('\n') : 'لا توجد اختبارات بعد'}

=== أداء المواد الدراسية (من الأضعف إلى الأقوى) ===
${subjectLines}

=== الاختبارات ذات نسبة الرسوب العالية ===
${weakLines}

=== الطلاب المتعثرون (أقل من 60%) - أقصى 10 ===
${strugglingLines}

=== مقارنة بين النماذج ===
${comparisonLines.length > 0 ? comparisonLines.join('\n') : 'لا توجد بيانات كافية للمقارنة'}

=== آخر نشاط تصحيح ===
${gradingLines}`;

    // Cache the result
    cachedContext = context;
    cachedAt = new Date();

    return context;
  } catch (error) {
    console.error('Error fetching school context for AI:', error);
    return 'حدث خطأ أثناء جلب بيانات المدرسة. البيانات غير متاحة حالياً.';
  }
}

/**
 * Invalidate the cache, forcing a fresh fetch on next call.
 */
export function invalidateSchoolContextCache(): void {
  cachedContext = null;
  cachedAt = null;
}
