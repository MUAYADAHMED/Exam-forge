import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
import { execFileSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import * as crypto from 'crypto';

function findPython(): string {
  // Try to resolve symlinks to actual binary
  const candidates = [
    '/home/z/.venv/bin/python3',
    '/home/z/.venv/bin/python',
    '/usr/bin/python3',
    '/usr/bin/python',
    'python3',
    'python',
  ].filter(Boolean) as string[];
  for (const p of candidates) {
    try {
      if (fs.existsSync(p)) {
        // Resolve symlinks to get the actual path
        try {
          const realPath = fs.realpathSync(p);
          if (fs.existsSync(realPath)) return realPath;
        } catch {
          return p;
        }
      }
    } catch {}
  }
  return 'python3';
}

export async function POST(request: Request) {
  try {
    // 1. Parse FormData
    const formData = await request.formData();
    const imageFile = formData.get('image') as File | null;

    // File size check (max 10MB)
    const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
    if (imageFile && imageFile.size > MAX_FILE_SIZE) {
      return NextResponse.json({ error: 'حجم الصورة كبير جداً. الحد الأقصى 10 ميجابايت.' }, { status: 400 });
    }

    const modelId = formData.get('modelId') as string | null;
    const examId = formData.get('examId') as string | null;
    const studentName = formData.get('studentName') as string | null;

    if (!imageFile) {
      return NextResponse.json({ error: 'Missing image file' }, { status: 400 });
    }

    // Support both modes:
    // - modelId: single model grading (backward compatible)
    // - examId: auto-detect model
    if (!modelId && !examId) {
      return NextResponse.json({ error: 'Missing modelId or examId' }, { status: 400 });
    }

    // 2. Save the uploaded image
    const uploadDir = path.join(process.cwd(), 'upload', 'omr_sheets');
    const visDir = path.join(process.cwd(), 'upload', 'omr_vis');
    fs.mkdirSync(uploadDir, { recursive: true });
    fs.mkdirSync(visDir, { recursive: true });

    const fileExt = path.extname(imageFile.name) || '.jpg';
    const uniqueId = crypto.randomUUID();
    const savedFileName = `${uniqueId}${fileExt}`;
    const savedImagePath = path.join(uploadDir, savedFileName);
    const visImagePath = path.join(visDir, `${uniqueId}_vis.jpg`);

    const imageBuffer = Buffer.from(await imageFile.arrayBuffer());
    fs.writeFileSync(savedImagePath, imageBuffer);

    // 3. Call Python OMR engine
    const scriptPath = path.join(process.cwd(), 'omr', 'omr_engine.py');

    const PYTHON_PATH = findPython();
    let detectedModelId: string | null = modelId;
    let stdout: string;

    if (modelId) {
      // ── Single model mode (backward compatible) ─────────────────────
      const model = await db.examModel.findUnique({
        where: { id: modelId },
        include: {
          questions: { orderBy: { questionOrder: 'asc' } },
          exam: true,
        },
      });

      if (!model) {
        return NextResponse.json({ error: 'Exam model not found' }, { status: 404 });
      }
      if (!model.questions.length) {
        return NextResponse.json({ error: 'Model has no questions' }, { status: 400 });
      }

      // Build answer key
      const answerKey: Record<string, string> = {};
      let tfCount = 0;
      let mcqCount = 0;

      const tfQuestions = model.questions.filter((q) => q.type === 'true_false');
      const mcqQuestions = model.questions.filter((q) => q.type === 'multiple_choice');
      tfCount = tfQuestions.length;
      mcqCount = mcqQuestions.length;

      tfQuestions.forEach((q, idx) => {
        answerKey[String(idx + 1)] = q.correctAnswer;
      });
      mcqQuestions.forEach((q, idx) => {
        answerKey[String(tfCount + idx + 1)] = q.correctAnswer;
      });

      const answerKeyJson = JSON.stringify(answerKey);

      try {
        stdout = execFileSync(PYTHON_PATH, [
          scriptPath,
          '--image', savedImagePath,
          '--answer-key', answerKeyJson,
          '--tf-count', String(tfCount),
          '--mcq-count', String(mcqCount),
          '--output-vis', visImagePath,
        ], {
          timeout: 120000,
          maxBuffer: 10 * 1024 * 1024,
          encoding: 'utf-8',
        });
      } catch (execError: unknown) {
        const errMsg = execError instanceof Error ? execError.message : String(execError);
        return NextResponse.json({ error: `OMR engine failed: ${errMsg}` }, { status: 500 });
      }
    } else {
      // ── Auto-detect mode ─────────────────────────────────────────────
      // Fetch all models for this exam
      const exam = await db.exam.findUnique({
        where: { id: examId! },
        include: {
          models: {
            include: {
              questions: { orderBy: { questionOrder: 'asc' } },
            },
          },
        },
      });

      if (!exam) {
        return NextResponse.json({ error: 'Exam not found' }, { status: 404 });
      }
      if (!exam.models.length) {
        return NextResponse.json({ error: 'Exam has no models' }, { status: 400 });
      }

      // Build models JSON for the Python engine
      const modelsForEngine = exam.models.map((m) => {
        const tfQ = m.questions.filter((q) => q.type === 'true_false');
        const mcqQ = m.questions.filter((q) => q.type === 'multiple_choice');

        const answerKey: Record<string, string> = {};
        tfQ.forEach((q, idx) => {
          answerKey[String(idx + 1)] = q.correctAnswer;
        });
        mcqQ.forEach((q, idx) => {
          answerKey[String(tfQ.length + idx + 1)] = q.correctAnswer;
        });

        return {
          id: m.id,
          name: m.name,
          modelCode: m.modelCode || `M${m.modelNumber || 1}`,
          modelNumber: m.modelNumber,
          examId: exam.id,
          tfCount: tfQ.length,
          mcqCount: mcqQ.length,
          answerKey,
        };
      });

      const modelsJson = JSON.stringify(modelsForEngine);

      try {
        stdout = execFileSync(PYTHON_PATH, [
          scriptPath,
          '--image', savedImagePath,
          '--detect-model',
          '--models-json', modelsJson,
          '--exam-id', examId!,
          '--output-vis', visImagePath,
        ], {
          timeout: 180000,
          maxBuffer: 10 * 1024 * 1024,
          encoding: 'utf-8',
        });
      } catch (execError: unknown) {
        const errMsg = execError instanceof Error ? execError.message : String(execError);
        return NextResponse.json({ error: `OMR engine failed: ${errMsg}` }, { status: 500 });
      }
    }

    // 4. Parse the JSON output from the Python script
    let omrResult: Record<string, unknown>;
    try {
      // The output may have warnings before JSON - find the first '{'
      const jsonStart = stdout.indexOf('{');
      if (jsonStart === -1) {
        return NextResponse.json(
          { error: 'OMR engine produced no JSON output', raw_output: stdout.substring(0, 1000) },
          { status: 500 }
        );
      }
      const jsonStr = stdout.substring(jsonStart);
      omrResult = JSON.parse(jsonStr);
    } catch (parseErr) {
      return NextResponse.json(
        { error: 'Failed to parse OMR engine output', raw_output: stdout.substring(0, 2000) },
        { status: 500 }
      );
    }

    if (!omrResult.success) {
      const omrError = omrResult.error || 'Unknown OMR error';
      return NextResponse.json({ error: `OMR processing error: ${omrError}` }, { status: 500 });
    }

    // Get the detected model ID from auto-detect result
    if (omrResult.detected_model) {
      const dm = omrResult.detected_model as { id?: string };
      if (dm.id) {
        detectedModelId = dm.id;
      }
    }

    if (!detectedModelId) {
      return NextResponse.json({ error: 'Could not determine model' }, { status: 400 });
    }

    // 5. Fetch the model for DB record
    const modelForDb = await db.examModel.findUnique({
      where: { id: detectedModelId },
      include: { exam: true },
    });

    if (!modelForDb) {
      return NextResponse.json({ error: 'Detected model not found in database' }, { status: 404 });
    }

    // 6. Save the grading result to the database
    const totalScore = Number(omrResult.total_score) || 0;
    const maxScore = Number(omrResult.max_score) || 0;
    const percentage = Number(omrResult.percentage) || 0;
    const correctAnswers = Number(omrResult.correct_count) || 0;
    const wrongAnswers = Number(omrResult.wrong_count) || 0;
    const unanswered = Number(omrResult.unanswered_count) || 0;
    const studentAnswers = omrResult.student_answers || {};
    const details = omrResult.details || [];

    // Create AnswerSheet record
    const sheet = await db.answerSheet.create({
      data: {
        examId: modelForDb.examId,
        modelId: modelForDb.id,
        studentName: studentName || null,
        status: 'completed',
        imagePath: savedImagePath,
      },
    });

    // Create Result record
    const result = await db.result.create({
      data: {
        sheetId: sheet.id,
        modelId: modelForDb.id,
        studentName: studentName || null,
        totalScore,
        maxScore,
        percentage,
        correctAnswers,
        wrongAnswers,
        unanswered,
        answers: JSON.stringify(studentAnswers),
      },
    });

    // 7. Return the full result including details
    return NextResponse.json({
      ...result,
      details,
      student_answers: studentAnswers,
      visualizationPath: visImagePath,
      detected_model: omrResult.detected_model || null,
      detection_method: omrResult.detection_method || 'single',
      model_name: modelForDb.name,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
