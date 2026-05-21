import { db } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';
import { authenticateRequest, safeParseBody } from '@/lib/api-auth';

function shuffleArray<T>(array: T[]): T[] {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

async function rephraseQuestionsWithAI(questions: { text: string; type: string }[]): Promise<string[]> {
  try {
    const ZAI = (await import('z-ai-web-dev-sdk')).default;
    const zai = await ZAI.create();

    // Only rephrase objective questions (not essay)
    const objectiveQs = questions.filter(q => q.type !== 'essay');

    if (objectiveQs.length === 0) return questions.map(q => q.text);

    const prompt = `أنت خبير في صياغة الاختبارات التعليمية. أعد صياغة كل سؤال بشكل مختلف تماماً مع الحفاظ على المعنى العلمي.
القواعد:
1. غير بنية الجملة جذرياً.
2. لا تغير الخيارات أبداً.
3. اجعل كل صياغة فريدة ومختلفة.

أرجع JSON فقط: {"rephrased": ["صياغة1", "صياغة2", ...]}
الأسئلة: ${JSON.stringify(objectiveQs.map(q => q.text))}`;

    const completion = await zai.chat.completions.create({
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.9,
      max_tokens: 6000,
    });

    const text = completion.choices[0]?.message?.content || '';
    const match = text.match(/\{[\s\S]*\}/);
    if (match) {
      const parsed = JSON.parse(match[0]);
      const arr: string[] = parsed.rephrased || [];
      // Map back to original order (only for objective questions)
      let objIdx = 0;
      return questions.map(q => {
        if (q.type === 'essay') return q.text;
        const rephrased = arr[objIdx] || q.text;
        objIdx++;
        return rephrased;
      });
    }
  } catch (e) {
    console.error('AI Rephrase failed, using original text:', e);
  }
  return questions.map(q => q.text);
}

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
    // subjectId filter via bank relation
    if (subjectId) {
      (where as Record<string, unknown>).bank = { subjectId };
    }

    const exams = await db.exam.findMany({
      where: Object.keys(where).length > 0 ? where : undefined,
      include: {
        bank: true,
        models: true,
        _count: { select: { models: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    const enrichedExams = exams.map(exam => {
      const linkedCount = (exam.models || []).filter((m: { studentName: string | null }) => m.studentName).length;
      return { ...exam, linkedStudentsCount: linkedCount };
    });
    return NextResponse.json(enrichedExams);
  } catch (error) {
    console.error('GET /api/exams error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء جلب بيانات الاختبارات' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  const parsed = await safeParseBody(request);
  if (parsed instanceof NextResponse) return parsed;
  const body = parsed.body;

  try {
  // Fetch students if studentIds provided
  const studentsMap = new Map<string, { name: string; studentId: string | null }>();
  let studentIds: string[] = body.studentIds || [];
  let modelsCount = body.modelsCount || 3;

  if (studentIds.length > 0) {
    const students = await db.student.findMany({ where: { id: { in: studentIds } } });
    for (const s of students) {
      studentsMap.set(s.id, { name: s.name, studentId: s.studentId });
    }
    modelsCount = students.length;
  }

  // Get school settings
  let schoolName = body.schoolName || 'مدرسة النور';
  try {
    const settings = await db.schoolSettings.findUnique({ where: { key: 'schoolName' } });
    if (settings) schoolName = settings.value;
  } catch {}

  // Auto-set grade, semester, examType from bank if not provided
  let examGrade = body.grade || null;
  let examSemester = body.semester || null;
  let examExamType = body.examType || null;

  if (body.bankId && (!examGrade || !examSemester || !examExamType)) {
    try {
      const bank = await db.questionBank.findUnique({ where: { id: body.bankId } });
      if (bank) {
        if (!examGrade && bank.grade) examGrade = bank.grade;
        if (!examSemester && bank.semester) examSemester = bank.semester;
        if (!examExamType && bank.examType) examExamType = bank.examType;
      }
    } catch {}
  }

  // Auto-generate title if not provided
  let examTitle = body.title;
  if (!examTitle || examTitle.trim() === '') {
    const parts = [];
    if (examExamType) parts.push('اختبار ' + examExamType);
    else parts.push('اختبار');
    try {
      const bank = await db.questionBank.findUnique({ where: { id: body.bankId } });
      if (bank) {
        parts.push(bank.subject);
        if (bank.grade) parts.push(bank.grade);
      }
    } catch {}
    examTitle = parts.join(' - ');
  }

  const exam = await db.exam.create({
    data: {
      title: examTitle,
      bankId: body.bankId,
      modelsCount,
      tfCount: body.tfCount || 10,
      mcCount: body.mcCount || 20,
      essayCount: body.essayCount || 0,
      essayMaxScore: body.essayMaxScore || 5,
      schoolName,
      status: body.status || 'draft',
      createdBy: body.createdBy || 'SYSTEM_USER',
      notes: body.notes || null,
      grade: examGrade,
      semester: examSemester,
      examType: examExamType,
    },
  });

  // Auto-generate models if bank has questions
  if (body.bankId && modelsCount > 0) {
    const bankQuestions = await db.question.findMany({
      where: { bankId: body.bankId },
    });

    const tfQuestions = bankQuestions.filter(q => q.type === 'true_false');
    const mcQuestions = bankQuestions.filter(q => q.type === 'multiple_choice');
    const essayQuestions = bankQuestions.filter(q => q.type === 'essay');

    const neededTf = Math.min(body.tfCount || 10, tfQuestions.length);
    const neededMc = Math.min(body.mcCount || 20, mcQuestions.length);
    const neededEssay = Math.min(body.essayCount || 0, essayQuestions.length);

    if (neededTf + neededMc + neededEssay > 0) {
      const useAI = body.useAI || false;

      // Pre-shuffle questions for each model
      const modelShuffles: { tf: typeof tfQuestions; mc: typeof mcQuestions; essay: typeof essayQuestions }[] = [];
      for (let m = 0; m < modelsCount; m++) {
        modelShuffles.push({
          tf: shuffleArray(tfQuestions).slice(0, neededTf),
          mc: shuffleArray(mcQuestions).slice(0, neededMc),
          essay: essayQuestions.length > 0 
            ? (useAI ? shuffleArray(essayQuestions).slice(0, neededEssay) : essayQuestions.slice(0, neededEssay))
            : [],
        });
      }

      // Collect rephrased texts
      const allRephrasedTexts: Map<number, string[]> = new Map();

      if (useAI && modelsCount > 1) {
        for (let m = 1; m < modelsCount; m++) {
          const { tf: shuffledTf, mc: shuffledMc } = modelShuffles[m];
          const allQs = [...shuffledTf, ...shuffledMc];
          
          if (allQs.length > 0) {
            try {
              const rephrased = await rephraseQuestionsWithAI(
                allQs.map(q => ({ text: q.text, type: q.type }))
              );
              allRephrasedTexts.set(m, rephrased);
            } catch (e) {
              console.error(`Failed to rephrase for model ${m + 1}:`, e);
            }
          }
        }
      }

      for (let m = 0; m < modelsCount; m++) {
        const modelCode = `MODEL_${String(m + 1).padStart(2, '0')}`;
        const studentData = studentIds.length > 0 ? studentsMap.get(studentIds[m]) : null;
        const modelName = studentData ? studentData.name : `النموذج ${m + 1}`;
        
        const createdModel = await db.examModel.create({
          data: {
            examId: exam.id,
            name: modelName,
            modelNumber: m + 1,
            modelCode,
            ...(studentData ? {
              studentName: studentData.name,
              seatNumber: studentData.studentId || null,
              qrData: JSON.stringify({
                examId: exam.id,
                modelId: '',
                studentName: studentData.name,
                studentId: studentData.studentId,
              }),
            } : {}),
          },
        });

        if (studentData) {
          await db.examModel.update({
            where: { id: createdModel.id },
            data: {
              qrData: JSON.stringify({
                examId: exam.id,
                modelId: createdModel.id,
                studentName: studentData.name,
                studentId: studentData.studentId,
              }),
            },
          });
        }

        const shuffledTf = modelShuffles[m].tf;
        const shuffledMc = modelShuffles[m].mc;
        const shuffledEssay = modelShuffles[m].essay;

        const rephrasedTexts = allRephrasedTexts.get(m);
        const useRephrased = useAI && m > 0 && rephrasedTexts;

        // Create T/F questions
        for (let i = 0; i < shuffledTf.length; i++) {
          const q = shuffledTf[i];
          await db.examQuestion.create({
            data: {
              modelId: createdModel.id,
              examId: exam.id,
              questionText: useRephrased ? (rephrasedTexts[i] || q.text) : q.text,
              type: 'true_false',
              correctAnswer: q.correctAnswer,
              choices: q.choices,
              maxScore: q.maxScore || 1,
              topic: q.topic,
              difficulty: q.difficulty,
              questionOrder: i + 1,
            },
          });
        }

        // Create MC questions
        for (let i = 0; i < shuffledMc.length; i++) {
          const q = shuffledMc[i];
          const rephrasedIdx = shuffledTf.length + i;
          await db.examQuestion.create({
            data: {
              modelId: createdModel.id,
              examId: exam.id,
              questionText: useRephrased ? (rephrasedTexts[rephrasedIdx] || q.text) : q.text,
              type: 'multiple_choice',
              choices: q.choices,
              correctAnswer: q.correctAnswer,
              maxScore: q.maxScore || 1,
              topic: q.topic,
              difficulty: q.difficulty,
              questionOrder: shuffledTf.length + i + 1,
            },
          });
        }

        // Create Essay questions
        for (let i = 0; i < shuffledEssay.length; i++) {
          const q = shuffledEssay[i];
          await db.examQuestion.create({
            data: {
              modelId: createdModel.id,
              examId: exam.id,
              questionText: q.text,
              type: 'essay',
              correctAnswer: q.correctAnswer, // model answer
              rubric: q.rubric,
              maxScore: q.maxScore || body.essayMaxScore || 5,
              topic: q.topic,
              difficulty: q.difficulty,
              questionOrder: shuffledTf.length + shuffledMc.length + i + 1,
            },
          });
        }
      }
    }
  }

  return NextResponse.json(exam);
  } catch (error) {
    console.error('POST /api/exams error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء إنشاء الاختبار' }, { status: 500 });
  }
}
