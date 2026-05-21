import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { authenticateRequest } from '@/lib/api-auth';
import ZAI from 'z-ai-web-dev-sdk';
import path from 'path';

// ===================== AI Provider Abstraction =====================

interface AIProviderConfig {
  provider: string;       // 'zai' | 'ollama' | 'google'
  ollamaBaseUrl?: string; // e.g. 'http://localhost:11434'
  ollamaModel?: string;   // e.g. 'llama3'
  googleApiKey?: string;
  googleModel?: string;
}

function getAIConfig(): AIProviderConfig {
  return {
    provider: process.env.AI_PROVIDER || 'zai',
    ollamaBaseUrl: process.env.OLLAMA_BASE_URL || 'http://localhost:11434',
    ollamaModel: process.env.OLLAMA_MODEL || 'llama3',
    googleApiKey: process.env.GOOGLE_AI_API_KEY || '',
    googleModel: process.env.GOOGLE_AI_MODEL || 'gemini-2.0-flash',
  };
}

async function callAI(messages: any[], config: AIProviderConfig, options?: { temperature?: number; max_tokens?: number }): Promise<string> {
  const temperature = options?.temperature ?? 0.7;
  const max_tokens = options?.max_tokens ?? 8000;

  // Try Ollama first if configured
  if (config.provider === 'ollama') {
    try {
      return await callOllama(messages, config, temperature, max_tokens);
    } catch (error: any) {
      console.error('Ollama AI Error, falling back to ZAI:', error.message);
      // Fallback to ZAI
      return await callZAI(messages, temperature, max_tokens);
    }
  }

  // Try Google AI first if configured
  if (config.provider === 'google' && config.googleApiKey) {
    try {
      return await callGoogleAI(messages, config, temperature, max_tokens);
    } catch (error: any) {
      console.error('Google AI Error, falling back to ZAI:', error.message);
      // Fallback to ZAI
      return await callZAI(messages, temperature, max_tokens);
    }
  }

  // Default: ZAI
  return await callZAI(messages, temperature, max_tokens);
}

async function callZAI(messages: any[], temperature: number, max_tokens: number): Promise<string> {
  const zai = await ZAI.create();
  const completion = await zai.chat.completions.create({
    messages,
    temperature,
    max_tokens,
  });

  if (!completion?.choices?.length) {
    throw new Error('لم يتم الحصول على استجابة من خدمة الذكاء الاصطناعي ZAI');
  }

  return completion.choices[0]?.message?.content || '';
}

async function callOllama(messages: any[], config: AIProviderConfig, temperature: number, max_tokens: number): Promise<string> {
  const baseUrl = config.ollamaBaseUrl || 'http://localhost:11434';
  const model = config.ollamaModel || 'llama3';

  // Convert messages to Ollama format
  const ollamaMessages = messages.map((m: any) => {
    // Handle multimodal content (image_url + text)
    if (Array.isArray(m.content)) {
      // Ollama vision models support images
      const textParts = m.content.filter((c: any) => c.type === 'text').map((c: any) => c.text);
      const imageParts = m.content.filter((c: any) => c.type === 'image_url').map((c: any) => {
        // Extract base64 from data URL
        const url = c.image_url?.url || '';
        const base64Match = url.match(/^data:([^;]+);base64,(.+)$/);
        return base64Match ? { type: 'image' as const, data: base64Match[2] } : null;
      }).filter(Boolean);

      return {
        role: m.role,
        content: textParts.join('\n'),
        ...(imageParts.length > 0 ? { images: imageParts.map((ip: any) => ip.data) } : {}),
      };
    }

    return { role: m.role, content: typeof m.content === 'string' ? m.content : '' };
  });

  const response = await fetch(`${baseUrl}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model,
      messages: ollamaMessages,
      stream: false,
      options: {
        temperature,
        num_predict: max_tokens,
      },
    }),
    signal: AbortSignal.timeout(180000), // 3 min timeout for Ollama
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(`Ollama error (${response.status}): ${errText}`);
  }

  const data = await response.json();
  return data.message?.content || '';
}

async function callGoogleAI(messages: any[], config: AIProviderConfig, temperature: number, max_tokens: number): Promise<string> {
  const apiKey = config.googleApiKey;
  const model = config.googleModel || 'gemini-2.0-flash';

  // Convert messages to Google AI format
  const contents: any[] = [];
  for (const m of messages) {
    if (m.role === 'system') {
      // Google AI uses systemInstruction separately
      continue;
    }

    if (Array.isArray(m.content)) {
      const parts: any[] = [];
      for (const c of m.content) {
        if (c.type === 'text') {
          parts.push({ text: c.text });
        } else if (c.type === 'image_url') {
          const url = c.image_url?.url || '';
          const base64Match = url.match(/^data:([^;]+);base64,(.+)$/);
          if (base64Match) {
            parts.push({
              inlineData: {
                mimeType: base64Match[1],
                data: base64Match[2],
              },
            });
          }
        }
      }
      contents.push({ role: m.role === 'assistant' ? 'model' : 'user', parts });
    } else {
      contents.push({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: typeof m.content === 'string' ? m.content : '' }],
      });
    }
  }

  // Get system message if any
  const systemMessage = messages.find((m: any) => m.role === 'system');
  const body: any = {
    contents,
    generationConfig: {
      temperature,
      maxOutputTokens: max_tokens,
    },
  };

  if (systemMessage) {
    body.systemInstruction = {
      parts: [{ text: typeof systemMessage.content === 'string' ? systemMessage.content : '' }],
    };
  }

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(120000),
    }
  );

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(`Google AI error (${response.status}): ${errText}`);
  }

  const data = await response.json();
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
  return text;
}

// ===================== PDF Text Extraction =====================

async function extractTextFromPDF(buffer: Buffer): Promise<string> {
  try {
    const pdfParse = (await import('pdf-parse')).default;
    const data = await pdfParse(buffer);
    return data.text || '';
  } catch (error) {
    console.error('PDF parse error:', error);
    return '';
  }
}

function extractTextFromDocx(buffer: Buffer): string {
  try {
    const AdmZip = require('adm-zip');
    const zip = new AdmZip(buffer);
    const docXml = zip.readAsText('word/document.xml');
    const textParts: string[] = [];
    const regex = /<w:t[^>]*>([^<]*)<\/w:t>/g;
    let match;
    while ((match = regex.exec(docXml)) !== null) {
      textParts.push(match[1]);
    }
    return textParts.join(' ');
  } catch {
    return '';
  }
}

// ===================== Main Route Handler =====================

const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB

export async function POST(request: NextRequest) {
  // Authenticate
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  try {
    const formData = await request.formData();
    const bankId = formData.get('bankId') as string;
    const file = formData.get('file') as File | null;
    const text = formData.get('text') as string | null;
    const tfCount = parseInt(formData.get('tfCount') as string) || 10;
    const mcCount = parseInt(formData.get('mcCount') as string) || 10;
    const difficulty = (formData.get('difficulty') as string) || 'mixed';
    const mcChoices = parseInt(formData.get('mcChoices') as string) || 4;
    const unique = formData.get('unique') !== 'false';
    const topic = (formData.get('topic') as string) || '';

    if (!bankId) {
      return NextResponse.json({ error: 'bankId مطلوب' }, { status: 400 });
    }

    // Check file size
    if (file && file.size > MAX_FILE_SIZE) {
      return NextResponse.json({ error: 'حجم الملف يجب ألا يتجاوز 50 ميجابايت' }, { status: 400 });
    }

    let extractedText = text || '';

    // Handle file upload - extract text from PDF instead of sending raw binary
    if (file) {
      const buffer = Buffer.from(await file.arrayBuffer());
      const fileName = file.name.toLowerCase();

      if (fileName.endsWith('.pdf')) {
        // Extract text from PDF using pdf-parse
        const pdfText = await extractTextFromPDF(buffer);
        if (pdfText.trim()) {
          // Combine with any existing text
          if (extractedText.trim()) {
            extractedText = pdfText + '\n\n--- نص إضافي ---\n\n' + extractedText;
          } else {
            extractedText = pdfText;
          }
        } else {
          // If pdf-parse failed to extract text, the PDF might be image-based
          // Try sending as image to vision model as fallback
          console.warn('PDF text extraction returned empty, trying vision model fallback');
          const base64 = buffer.toString('base64');
          return await generateFromAI(bankId, base64, 'application/pdf', tfCount, mcCount, extractedText || undefined, difficulty, mcChoices, unique, topic);
        }
      } else if (fileName.endsWith('.docx') || fileName.endsWith('.doc')) {
        const docxText = extractTextFromDocx(buffer);
        if (extractedText.trim() && docxText.trim()) {
          extractedText = docxText + '\n\n--- نص إضافي ---\n\n' + extractedText;
        } else {
          extractedText = docxText || extractedText;
        }
      } else if (fileName.endsWith('.txt')) {
        const txtContent = buffer.toString('utf-8');
        if (extractedText.trim() && txtContent.trim()) {
          extractedText = txtContent + '\n\n--- نص إضافي ---\n\n' + extractedText;
        } else {
          extractedText = txtContent || extractedText;
        }
      }
    }

    if (!extractedText.trim()) {
      return NextResponse.json({ error: 'لا يوجد نص أو ملف صالح للاستخراج منه' }, { status: 400 });
    }

    // Truncate extremely long text to avoid token limits
    const MAX_TEXT_LENGTH = 50000;
    if (extractedText.length > MAX_TEXT_LENGTH) {
      extractedText = extractedText.substring(0, MAX_TEXT_LENGTH) + '\n\n[... تم اقتطاع النص لطوله ...]';
    }

    return await generateFromAI(bankId, null, null, tfCount, mcCount, extractedText, difficulty, mcChoices, unique, topic);
  } catch (error: any) {
    console.error('AI Generation Error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء توليد الأسئلة: ' + (error.message || 'خطأ غير معروف') }, { status: 500 });
  }
}

async function generateFromAI(
  bankId: string,
  fileBase64: string | null,
  mimeType: string | null,
  tfCount: number,
  mcCount: number,
  text?: string,
  difficulty: string = 'mixed',
  mcChoices: number = 4,
  unique: boolean = true,
  topic: string = ''
) {
  const config = getAIConfig();
  const totalDesired = tfCount + mcCount;
  const sourceDesc = fileBase64 ? 'الملف المرفق' : 'النص المرفق';

  const difficultyMap: Record<string, string> = {
    easy: 'سهل فقط - أسئلة بسيطة ومباشرة',
    medium: 'متوسط فقط - أسئلة تتطلب تفكير وتحليل',
    hard: 'صعب فقط - أسئلة متقدمة وتحليلية عميقة',
    mixed: 'مختلط - ثلث سهل وثلث متوسط وثلث صعب',
  };

  const prompt = `
    أنت خبير في المناهج التعليمية اليمنية. استخرج بدقة ${tfCount} أسئلة صح/خطأ و ${mcCount} أسئلة اختيار من متعدد من ${sourceDesc}.

    الشروط الصارمة:
    1. يجب أن يكون العدد الإجمالي للأسئلة المستخرجة هو ${totalDesired} سؤالاً بالضبط.
    2. يجب أن تكون الأسئلة باللغة العربية وذات جودة تعليمية عالية.
    3. بالنسبة لأسئلة الاختيارات، يجب توفير ${mcChoices} خيارات لكل سؤال.
    4. مستوى الصعوبة المطلوب: ${difficultyMap[difficulty] || difficultyMap.mixed}.
    ${topic ? `5. ركز على الموضوع التالي: ${topic}.` : '5. غطّي موضوعات متنوعة من المحتوى.'}
    6. صنف كل سؤال حسب الموضوع والصعوبة (easy, medium, hard).
    7. أرجع النتيجة بتنسيق JSON حصراً كقائمة (Array).
    ${unique ? '8. اجعل كل سؤال فريداً وقابلاً لإعادة الصياغة لاحقاً لإنشاء نماذج مختلفة لكل طالب.' : ''}

    التنسيق المطلوب لكل عنصر:
    {
      "questionText": "نص السؤال",
      "type": "true_false" أو "multiple_choice",
      "correctAnswer": "true"/"false" للصح والخطأ، مؤشر الصواب للاختيارات (0-${mcChoices - 1}),
      "choices": ["خيار 1", "خيار 2", ..., "خيار ${mcChoices}"] (فقط للاختيار من متعدد),
      "topic": "موضوع السؤال",
      "difficulty": "easy" أو "medium" أو "hard"
    }

    ${text ? `النص المراد الاستخراج منه:\n${text}` : ''}
  `;

  const messages: any[] = [];

  // If we have a file as base64 (fallback for image-based PDFs), include it as image context
  if (fileBase64 && mimeType) {
    messages.push({
      role: 'user',
      content: [
        {
          type: 'image_url',
          image_url: {
            url: `data:${mimeType};base64,${fileBase64}`,
          },
        },
        {
          type: 'text',
          text: prompt,
        },
      ],
    });
  } else {
    messages.push({
      role: 'user',
      content: prompt,
    });
  }

  // Call AI with provider abstraction
  let responseText: string;
  try {
    responseText = await callAI(messages, config, { temperature: 0.7, max_tokens: 8000 });
  } catch (aiError: any) {
    console.error('AI Error:', aiError);
    return NextResponse.json({ error: 'فشل الاتصال بخدمة الذكاء الاصطناعي: ' + (aiError.message || 'خطأ غير معروف') }, { status: 500 });
  }

  if (!responseText || responseText.trim() === '') {
    return NextResponse.json({ error: 'لم يتم الحصول على استجابة من الذكاء الاصطناعي' }, { status: 500 });
  }

  // Parse JSON from response
  let questions: any[] = [];
  try {
    const jsonMatch = responseText.match(/\[[\s\S]*\]/);
    if (jsonMatch) {
      questions = JSON.parse(jsonMatch[0]);
    }
  } catch {
    return NextResponse.json({ error: 'فشل في تحليل استجابة الذكاء الاصطناعي', raw: responseText.substring(0, 2000) }, { status: 500 });
  }

  // Save questions to database
  const savedQuestions = [];
  for (let i = 0; i < questions.length; i++) {
    const q = questions[i];
    if (!q.questionText) continue;

    try {
      const saved = await db.question.create({
        data: {
          bankId,
          type: q.type || 'true_false',
          text: q.questionText,
          choices: q.choices ? JSON.stringify(q.choices) : null,
          correctAnswer: q.correctAnswer || (q.type === 'true_false' ? 'true' : '0'),
          topic: q.topic || null,
          difficulty: q.difficulty || null,
          orderIndex: i,
        },
      });
      savedQuestions.push(saved);
    } catch (dbError) {
      console.error('Failed to save question:', dbError);
    }
  }

  return NextResponse.json({
    success: true,
    count: savedQuestions.length,
    questions: savedQuestions,
  });
}
