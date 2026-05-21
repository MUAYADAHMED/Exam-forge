import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { authenticateRequest } from '@/lib/api-auth';
import fs from 'fs';
import path from 'path';

// .env file path
const ENV_PATH = path.join(process.cwd(), '.env');

interface AISettings {
  provider: string;       // 'zai' | 'ollama' | 'google'
  ollamaBaseUrl: string;
  ollamaModel: string;
  googleApiKey: string;
  googleModel: string;
}

function getCurrentSettings(): AISettings {
  return {
    provider: process.env.AI_PROVIDER || 'zai',
    ollamaBaseUrl: process.env.OLLAMA_BASE_URL || 'http://localhost:11434',
    ollamaModel: process.env.OLLAMA_MODEL || 'llama3',
    googleApiKey: process.env.GOOGLE_AI_API_KEY || '',
    googleModel: process.env.GOOGLE_AI_MODEL || 'gemini-2.0-flash',
  };
}

function updateEnvFile(updates: Record<string, string>) {
  let envContent = '';

  // Read existing .env
  if (fs.existsSync(ENV_PATH)) {
    envContent = fs.readFileSync(ENV_PATH, 'utf-8');
  }

  for (const [key, value] of Object.entries(updates)) {
    const regex = new RegExp(`^${key}=.*$`, 'm');
    if (regex.test(envContent)) {
      envContent = envContent.replace(regex, `${key}=${value}`);
    } else {
      // Add new line if key doesn't exist
      if (!envContent.endsWith('\n')) {
        envContent += '\n';
      }
      envContent += `${key}=${value}\n`;
    }
  }

  fs.writeFileSync(ENV_PATH, envContent, 'utf-8');

  // Update process.env for current process
  for (const [key, value] of Object.entries(updates)) {
    process.env[key] = value;
  }
}

// GET: Retrieve current AI settings
export async function GET(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  try {
    const settings = getCurrentSettings();

    // Check if Ollama is accessible
    let ollamaStatus = 'disconnected';
    let ollamaModels: string[] = [];
    if (settings.ollamaBaseUrl) {
      try {
        const res = await fetch(`${settings.ollamaBaseUrl}/api/tags`, {
          signal: AbortSignal.timeout(5000),
        });
        if (res.ok) {
          const data = await res.json();
          ollamaModels = (data.models || []).map((m: any) => m.name || m.model || m);
          ollamaStatus = 'connected';
        }
      } catch {
        ollamaStatus = 'disconnected';
      }
    }

    return NextResponse.json({
      settings,
      ollamaStatus,
      ollamaModels,
    });
  } catch (error) {
    console.error('Error fetching AI settings:', error);
    return NextResponse.json({ error: 'فشل في جلب إعدادات الذكاء الاصطناعي' }, { status: 500 });
  }
}

// PUT: Update AI settings
export async function PUT(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  try {
    const body = await request.json();

    const updates: Record<string, string> = {};

    if (body.provider) {
      const validProviders = ['zai', 'ollama', 'google'];
      if (!validProviders.includes(body.provider)) {
        return NextResponse.json({ error: 'مزود غير صالح. الخيارات: zai, ollama, google' }, { status: 400 });
      }
      updates.AI_PROVIDER = body.provider;
    }

    if (body.ollamaBaseUrl !== undefined) {
      updates.OLLAMA_BASE_URL = body.ollamaBaseUrl;
    }

    if (body.ollamaModel !== undefined) {
      updates.OLLAMA_MODEL = body.ollamaModel;
    }

    if (body.googleApiKey !== undefined) {
      updates.GOOGLE_AI_API_KEY = body.googleApiKey;
    }

    if (body.googleModel !== undefined) {
      updates.GOOGLE_AI_MODEL = body.googleModel;
    }

    if (Object.keys(updates).length > 0) {
      updateEnvFile(updates);
    }

    // Verify Ollama connection if switching to ollama
    let ollamaStatus = 'disconnected';
    let ollamaModels: string[] = [];
    const baseUrl = updates.OLLAMA_BASE_URL || process.env.OLLAMA_BASE_URL || 'http://localhost:11434';

    try {
      const res = await fetch(`${baseUrl}/api/tags`, {
        signal: AbortSignal.timeout(5000),
      });
      if (res.ok) {
        const data = await res.json();
        ollamaModels = (data.models || []).map((m: any) => m.name || m.model || m);
        ollamaStatus = 'connected';
      }
    } catch {
      ollamaStatus = 'disconnected';
    }

    return NextResponse.json({
      success: true,
      message: 'تم حفظ إعدادات الذكاء الاصطناعي بنجاح',
      settings: getCurrentSettings(),
      ollamaStatus,
      ollamaModels,
    });
  } catch (error) {
    console.error('Error updating AI settings:', error);
    return NextResponse.json({ error: 'فشل في حفظ إعدادات الذكاء الاصطناعي' }, { status: 500 });
  }
}

// POST: Test AI connection
export async function POST(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  try {
    const body = await request.json();
    const provider = body.provider || process.env.AI_PROVIDER || 'zai';

    if (provider === 'ollama') {
      const baseUrl = body.ollamaBaseUrl || process.env.OLLAMA_BASE_URL || 'http://localhost:11434';
      const model = body.ollamaModel || process.env.OLLAMA_MODEL || 'llama3';

      try {
        const res = await fetch(`${baseUrl}/api/chat`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model,
            messages: [{ role: 'user', content: 'قل مرحباً' }],
            stream: false,
            options: { num_predict: 50 },
          }),
          signal: AbortSignal.timeout(30000),
        });

        if (!res.ok) {
          const errText = await res.text().catch(() => '');
          return NextResponse.json({
            success: false,
            provider: 'ollama',
            error: `Ollama error (${res.status}): ${errText}`,
          });
        }

        const data = await res.json();
        return NextResponse.json({
          success: true,
          provider: 'ollama',
          model,
          response: data.message?.content || '',
        });
      } catch (error: any) {
        return NextResponse.json({
          success: false,
          provider: 'ollama',
          error: `فشل الاتصال بـ Ollama: ${error.message}`,
        });
      }
    }

    if (provider === 'google') {
      const apiKey = body.googleApiKey || process.env.GOOGLE_AI_API_KEY;
      const model = body.googleModel || process.env.GOOGLE_AI_MODEL || 'gemini-2.0-flash';

      if (!apiKey) {
        return NextResponse.json({ success: false, provider: 'google', error: 'مفتاح Google AI مطلوب' });
      }

      try {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ role: 'user', parts: [{ text: 'قل مرحباً' }] }],
              generationConfig: { maxOutputTokens: 50 },
            }),
            signal: AbortSignal.timeout(30000),
          }
        );

        if (!res.ok) {
          const errText = await res.text().catch(() => '');
          return NextResponse.json({ success: false, provider: 'google', error: `Google AI error (${res.status}): ${errText}` });
        }

        const data = await res.json();
        return NextResponse.json({
          success: true,
          provider: 'google',
          model,
          response: data.candidates?.[0]?.content?.parts?.[0]?.text || '',
        });
      } catch (error: any) {
        return NextResponse.json({ success: false, provider: 'google', error: `فشل الاتصال بـ Google AI: ${error.message}` });
      }
    }

    // Test ZAI (default)
    try {
      const ZAI = (await import('z-ai-web-dev-sdk')).default;
      const zai = await ZAI.create();
      const completion = await zai.chat.completions.create({
        messages: [{ role: 'user', content: 'قل مرحباً' }],
        max_tokens: 50,
      });
      return NextResponse.json({
        success: true,
        provider: 'zai',
        response: completion.choices[0]?.message?.content || '',
      });
    } catch (error: any) {
      return NextResponse.json({ success: false, provider: 'zai', error: `فشل الاتصال بـ ZAI: ${error.message}` });
    }
  } catch (error: any) {
    console.error('AI test error:', error);
    return NextResponse.json({ error: 'فشل في اختبار الاتصال' }, { status: 500 });
  }
}
