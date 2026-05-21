import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
import { authenticateRequest, safeParseBody } from '@/lib/api-auth';
import type { NextRequest } from 'next/server';

// GET /api/certificates/templates - List templates or get single by ?id=xxx
export async function GET(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    // Get single template by ID
    if (id) {
      const template = await db.certificateTemplate.findUnique({ where: { id } });
      if (!template) {
        return NextResponse.json({ error: 'القالب غير موجود' }, { status: 404 });
      }
      return NextResponse.json(template);
    }

    const type = searchParams.get('type');
    const isActive = searchParams.get('isActive');

    const where: Record<string, unknown> = {};
    if (type) where.type = type;
    if (isActive !== null && isActive !== undefined && isActive !== '') {
      where.isActive = isActive === 'true';
    }

    const templates = await db.certificateTemplate.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ data: templates, total: templates.length });
  } catch (error) {
    console.error('GET /api/certificates/templates error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء جلب القوالب' }, { status: 500 });
  }
}

// POST /api/certificates/templates - Create a template
export async function POST(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  const parsed = await safeParseBody(request);
  if (parsed instanceof NextResponse) return parsed;
  const body = parsed.body;

  try {
    if (!body.name || typeof body.name !== 'string' || !body.name.trim()) {
      return NextResponse.json({ error: 'اسم القالب مطلوب' }, { status: 400 });
    }
    if (!body.type || typeof body.type !== 'string') {
      return NextResponse.json({ error: 'نوع القالب مطلوب' }, { status: 400 });
    }

    const validTypes = ['appreciation', 'excellence', 'transfer', 'graduation', 'transcript', 'other'];
    if (!validTypes.includes(body.type)) {
      return NextResponse.json({ error: 'نوع القالب غير صالح' }, { status: 400 });
    }

    const config = body.config
      ? (typeof body.config === 'string' ? body.config : JSON.stringify(body.config))
      : JSON.stringify({});

    const template = await db.certificateTemplate.create({
      data: {
        name: body.name.trim(),
        type: body.type,
        description: body.description || null,
        config,
        isActive: body.isActive !== undefined ? body.isActive : true,
        createdBy: (auth as { user: { userId: string } }).user?.userId || null,
      },
    });

    return NextResponse.json(template, { status: 201 });
  } catch (error) {
    console.error('POST /api/certificates/templates error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء إنشاء القالب' }, { status: 500 });
  }
}

// PUT /api/certificates/templates - Update a template (id in body)
export async function PUT(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  const parsed = await safeParseBody(request);
  if (parsed instanceof NextResponse) return parsed;
  const body = parsed.body;

  try {
    if (!body.id) {
      return NextResponse.json({ error: 'معرف القالب مطلوب' }, { status: 400 });
    }

    const existing = await db.certificateTemplate.findUnique({ where: { id: body.id } });
    if (!existing) {
      return NextResponse.json({ error: 'القالب غير موجود' }, { status: 404 });
    }

    if (body.type) {
      const validTypes = ['appreciation', 'excellence', 'transfer', 'graduation', 'transcript', 'other'];
      if (!validTypes.includes(body.type)) {
        return NextResponse.json({ error: 'نوع القالب غير صالح' }, { status: 400 });
      }
    }

    const updated = await db.certificateTemplate.update({
      where: { id: body.id },
      data: {
        name: body.name !== undefined ? body.name.trim() : existing.name,
        type: body.type !== undefined ? body.type : existing.type,
        description: body.description !== undefined ? (body.description || null) : existing.description,
        config: body.config !== undefined
          ? (typeof body.config === 'string' ? body.config : JSON.stringify(body.config))
          : existing.config,
        isActive: body.isActive !== undefined ? body.isActive : existing.isActive,
      },
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error('PUT /api/certificates/templates error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء تحديث القالب' }, { status: 500 });
  }
}

// PATCH /api/certificates/templates - Toggle isActive
export async function PATCH(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  const parsed = await safeParseBody(request);
  if (parsed instanceof NextResponse) return parsed;
  const body = parsed.body;

  try {
    if (!body.id) {
      return NextResponse.json({ error: 'معرف القالب مطلوب' }, { status: 400 });
    }

    const existing = await db.certificateTemplate.findUnique({ where: { id: body.id } });
    if (!existing) {
      return NextResponse.json({ error: 'القالب غير موجود' }, { status: 404 });
    }

    const updated = await db.certificateTemplate.update({
      where: { id: body.id },
      data: {
        isActive: body.isActive !== undefined ? body.isActive : !existing.isActive,
      },
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error('PATCH /api/certificates/templates error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء تحديث القالب' }, { status: 500 });
  }
}

// DELETE /api/certificates/templates - Delete a template
export async function DELETE(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ error: 'معرف القالب مطلوب' }, { status: 400 });
    }

    const existing = await db.certificateTemplate.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: 'القالب غير موجود' }, { status: 404 });
    }

    await db.certificateTemplate.delete({ where: { id } });
    return NextResponse.json({ success: true, message: 'تم حذف القالب بنجاح' });
  } catch (error) {
    console.error('DELETE /api/certificates/templates error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء حذف القالب' }, { status: 500 });
  }
}
