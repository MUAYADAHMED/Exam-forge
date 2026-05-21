import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { authenticateRequest } from '@/lib/api-auth';
import { getSchoolContext } from '@/lib/ai-context';
import ZAI from 'z-ai-web-dev-sdk';

// ===================== AI Provider Abstraction =====================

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
  const temperature = options?.temperature ?? 0.7;
  const max_tokens = options?.max_tokens ?? 2500;

  if (config.provider === 'ollama') {
    try {
      return await callOllama(messages, config, temperature, max_tokens);
    } catch (error: any) {
      console.error('Ollama chat error, falling back to ZAI:', error.message);
      return await callZAI(messages, temperature, max_tokens);
    }
  }

  if (config.provider === 'google' && config.googleApiKey) {
    try {
      return await callGoogleAI(messages, config, temperature, max_tokens);
    } catch (error: any) {
      console.error('Google AI chat error, falling back to ZAI:', error.message);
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
  const ollamaMessages = messages.map((m: any) => ({ role: m.role === 'system' ? 'system' : m.role, content: typeof m.content === 'string' ? m.content : '' }));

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

// ===================== Route Handlers =====================

export async function POST(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  try {
    const body = await request.json();
    const { message, conversationId } = body;

    if (!message) {
      return NextResponse.json({ error: 'الرسالة مطلوبة' }, { status: 400 });
    }

    // Fetch comprehensive school context (cached for 5 minutes)
    const schoolContext = await getSchoolContext();
    const config = getAIConfig();

    const systemPrompt = `أنت مساعد ذكي لنظام Exam Forge لإدارة الاختبارات في مدرسة. عندك البيانات الحقيقية التالية للمدرسة. استخدمها للإجابة على أسئلة المعلم والإدارة. كن دقيقاً وأضف توصيات عملية مبنية على البيانات.

${schoolContext}

قواعد مهمة:
- أجب بالعربية دائماً
- إذا سُئلت عن أداء الطلاب، استخدم البيانات الفعلية المذكورة أعلاه
- قدم توصيات مبنية على الأرقام الواقعية
- كن مختصراً ومفيداً
- إذا طُلب منك تقرير أو تحليل، استخدم البيانات الحقيقية المتوفرة
- إذا لم تتوفر بيانات كافية لسؤال معين، وضح ذلك بوضوح
- استخدم الأرقام والنسب المئوية من البيانات المذكورة أعلاه
- قدم حلولاً عملية قابلة للتطبيق`;

    // Save user message
    await db.aiConversation.create({
      data: { userId: conversationId || auth.user.userId, role: 'user', content: message },
    });

    // Build conversation history: include last 10 messages for context
    const recentHistory = await db.aiConversation.findMany({
      where: conversationId ? { userId: conversationId } : { userId: auth.user.userId },
      orderBy: { createdAt: 'desc' },
      take: 10,
    });

    // Reverse to chronological order, exclude the just-saved message
    const historyMessages = recentHistory
      .filter(m => m.role === 'user' || m.role === 'assistant')
      .reverse()
      .slice(0, -1)
      .map(m => ({
        role: m.role as 'user' | 'assistant',
        content: m.content,
      }));

    const reply = await callAI([
      { role: 'system', content: systemPrompt },
      ...historyMessages,
      { role: 'user', content: message },
    ], config, { temperature: 0.7, max_tokens: 2500 });

    // Save assistant reply
    await db.aiConversation.create({
      data: {
        userId: conversationId || auth.user.userId,
        role: 'assistant',
        content: reply,
        context: JSON.stringify({ hasSchoolData: true }),
      },
    });

    return NextResponse.json({ reply });
  } catch (error: any) {
    console.error('AI Assistant error:', error);
    return NextResponse.json(
      { error: 'حدث خطأ أثناء معالجة طلبك. يرجى المحاولة مرة أخرى.' },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  try {
    const { searchParams } = new URL(request.url);
    const conversationId = searchParams.get('conversationId');

    const whereClause = conversationId ? { userId: conversationId } : { userId: auth.user.userId };

    const conversations = await db.aiConversation.findMany({
      where: whereClause,
      orderBy: { createdAt: 'desc' },
      take: 20,
    });

    return NextResponse.json(conversations.reverse());
  } catch (error) {
    console.error('Error loading chat history:', error);
    return NextResponse.json([], { status: 200 });
  }
}

export async function DELETE(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  try {
    const { searchParams } = new URL(request.url);
    const conversationId = searchParams.get('conversationId');

    const whereClause = conversationId ? { userId: conversationId } : { userId: auth.user.userId };

    await db.aiConversation.deleteMany({ where: whereClause });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error clearing chat:', error);
    return NextResponse.json({ error: 'فشل في مسح المحادثة' }, { status: 500 });
  }
}
