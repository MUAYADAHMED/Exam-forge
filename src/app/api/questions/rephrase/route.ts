import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { authenticateRequest } from '@/lib/api-auth';
import ZAI from 'z-ai-web-dev-sdk';

// ===================== AI Provider (same as generate route) =====================

interface AIProviderConfig {
  provider: string;
  ollamaBaseUrl?: string;
  ollamaModel?: string;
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
  const temperature = options?.temperature ?? 0.9;
  const max_tokens = options?.max_tokens ?? 4000;

  if (config.provider === 'ollama') {
    try {
      return await callOllama(messages, config, temperature, max_tokens);
    } catch (error: any) {
      console.error('Ollama rephrase error, falling back to ZAI:', error.message);
      return await callZAI(messages, temperature, max_tokens);
    }
  }

  if (config.provider === 'google' && config.googleApiKey) {
    try {
      return await callGoogleAI(messages, config, temperature, max_tokens);
    } catch (error: any) {
      console.error('Google AI rephrase error, falling back to ZAI:', error.message);
      return await callZAI(messages, temperature, max_tokens);
    }
  }

  return await callZAI(messages, temperature, max_tokens);
}

async function callZAI(messages: any[], temperature: number, max_tokens: number): Promise<string> {
  const zai = await ZAI.create();
  const completion = await zai.chat.completions.create({ messages, temperature, max_tokens });
  if (!completion?.choices?.length) throw new Error('ZAI returned empty response');
  return completion.choices[0]?.message?.content || '';
}

async function callOllama(messages: any[], config: AIProviderConfig, temperature: number, max_tokens: number): Promise<string> {
  const baseUrl = config.ollamaBaseUrl || 'http://localhost:11434';
  const model = config.ollamaModel || 'llama3';
  const ollamaMessages = messages.map((m: any) => ({ role: m.role, content: typeof m.content === 'string' ? m.content : '' }));

  const response = await fetch(`${baseUrl}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ model, messages: ollamaMessages, stream: false, options: { temperature, num_predict: max_tokens } }),
    signal: AbortSignal.timeout(120000),
  });

  if (!response.ok) throw new Error(`Ollama error (${response.status})`);
  const data = await response.json();
  return data.message?.content || '';
}

async function callGoogleAI(messages: any[], config: AIProviderConfig, temperature: number, max_tokens: number): Promise<string> {
  const apiKey = config.googleApiKey;
  const model = config.googleModel || 'gemini-2.0-flash';
  const contents: any[] = [];
  for (const m of messages) {
    if (m.role === 'system') continue;
    contents.push({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: typeof m.content === 'string' ? m.content : '' }],
    });
  }
  const systemMessage = messages.find((m: any) => m.role === 'system');
  const body: any = { contents, generationConfig: { temperature, maxOutputTokens: max_tokens } };
  if (systemMessage) body.systemInstruction = { parts: [{ text: systemMessage.content }] };

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
    { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(120000) }
  );
  if (!response.ok) throw new Error(`Google AI error (${response.status})`);
  const data = await response.json();
  return data.candidates?.[0]?.content?.parts?.[0]?.text || '';
}

// ===================== Route Handler =====================

export async function POST(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  try {
    const { questions } = await request.json();

    if (!questions || !Array.isArray(questions)) {
      return NextResponse.json({ error: 'questions array is required' }, { status: 400 });
    }

    const config = getAIConfig();

    const prompt = `أنت خبير في صياغة الاختبارات التعليمية. مهمتك هي إعادة صياغة الأسئلة التالية باللغة العربية بطرق متنوعة.
القواعد:
1. غير بنية الجملة بشكل جذري مع الحفاظ على المعنى.
2. لا تغير الخيارات - أعد صياغة نص السؤال فقط.
3. وفر صياغة مختلفة وفريدة لكل سؤال.
4. لا تغير ترتيب أو محتوى الخيارات أبداً.

أرجع النتيجة بتنسيق JSON: {"rephrased": ["صياغة جديدة لكل سؤال", ...]}
الأسئلة:
${JSON.stringify(questions.map((q: any) => q.questionText))}`;

    const responseText = await callAI([{ role: 'user', content: prompt }], config, { temperature: 0.9, max_tokens: 4000 });

    let rephrased: string[] = [];
    try {
      const jsonMatch = responseText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        rephrased = parsed.rephrased || [];
      }
    } catch {}

    // Ensure rephrased array matches questions count
    while (rephrased.length < questions.length) {
      rephrased.push(questions[rephrased.length]?.questionText || '');
    }

    return NextResponse.json({ rephrased });
  } catch (error: any) {
    console.error('Rephrase Error:', error);
    return NextResponse.json({ error: error.message || 'Failed to rephrase' }, { status: 500 });
  }
}
