import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
import { authenticateRequest, safeParseBody } from '@/lib/api-auth';
import type { NextRequest } from 'next/server';

export async function POST(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  const parsed = await safeParseBody(request);
  if (parsed instanceof NextResponse) return parsed;
  const body = parsed.body;

  try {
    if (!body.ids) {
      return NextResponse.json({ error: 'معرفات الطلاب مطلوبة' }, { status: 400 });
    }

    if (!Array.isArray(body.ids)) {
      return NextResponse.json({ error: 'صيغة غير صحيحة' }, { status: 400 });
    }

    if (body.ids.length === 0) {
      return NextResponse.json({ error: 'معرفات الطلاب مطلوبة' }, { status: 400 });
    }

    const result = await db.student.deleteMany({
      where: {
        id: { in: body.ids },
      },
    });

    return NextResponse.json({ success: true, count: result.count });
  } catch (error) {
    console.error('Bulk delete students error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء الحذف' }, { status: 500 });
  }
}
