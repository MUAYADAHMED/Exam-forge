import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
import ZAI from 'z-ai-web-dev-sdk';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const models = await db.examModel.findMany({
    where: { examId: id },
    include: { questions: { orderBy: { questionOrder: 'asc' } } },
    orderBy: { modelNumber: 'asc' },
  });
  return NextResponse.json(models);
}

// Helper function to rephrase questions using AI
async function rephraseQuestions(questions: any[]): Promise<string[]> {
  try {
    const zai = await ZAI.create();
    
    const prompt = `أنت خبير في صياغة الاختبارات التعليمية. أعد صياغة كل سؤال من الأسئلة التالية بشكل مختلف تماماً مع الحفاظ على المعنى العلمي.
القواعد:
1. غير بنية الجملة جذرياً.
2. لا تغير الخيارات أبداً.
3. اجعل كل صياغة فريدة ومختلفة.

أرجع JSON فقط: {"rephrased": ["صياغة1", "صياغة2", ...]}
الأسئلة: ${JSON.stringify(questions.map(q => q.questionText))}`;

    const completion = await zai.chat.completions.create({
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.9,
      max_tokens: 6000,
    });

    const text = completion.choices[0]?.message?.content || '';
    const match = text.match(/\{[\s\S]*\}/);
    if (match) {
      const parsed = JSON.parse(match[0]);
      const arr = parsed.rephrased || [];
      while (arr.length < questions.length) arr.push(questions[arr.length]?.questionText || '');
      return arr;
    }
  } catch (e) {
    console.error('Rephrase failed:', e);
  }
  return questions.map(q => q.questionText);
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await request.json();
  const useAI = body.useAI || false;

  for (let modelIdx = 0; modelIdx < body.models.length; modelIdx++) {
    const model = body.models[modelIdx];
    let modelQuestions = model.questions || [];

    // If AI rephrasing is enabled and this is not the first model, rephrase questions
    if (useAI && modelIdx > 0 && modelQuestions.length > 0) {
      try {
        const rephrased = await rephraseQuestions(modelQuestions);
        modelQuestions = modelQuestions.map((q: any, idx: number) => ({
          ...q,
          questionText: rephrased[idx] || q.questionText,
        }));
      } catch (e) {
        console.error(`Failed to rephrase model ${modelIdx}:`, e);
      }
    }

    const createdModel = await db.examModel.create({
      data: {
        examId: id,
        name: model.name,
        modelNumber: model.modelNumber || null,
        modelCode: model.modelCode || null,
        studentName: model.studentName || null,
        seatNumber: model.seatNumber || null,
        qrData: model.qrData || null,
        barcodeData: model.barcodeData || null,
      },
    });

    if (modelQuestions.length > 0) {
      for (const q of modelQuestions) {
        await db.examQuestion.create({
          data: {
            modelId: createdModel.id,
            examId: id,
            questionText: q.questionText,
            type: q.type,
            choices: q.choices ? (typeof q.choices === 'string' ? q.choices : JSON.stringify(q.choices)) : null,
            correctAnswer: q.correctAnswer,
            topic: q.topic || null,
            difficulty: q.difficulty || null,
            questionOrder: q.questionOrder || 0,
          },
        });
      }
    }
  }

  return NextResponse.json({ success: true });
}
