import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
import { authenticateRequest, safeParseBody } from '@/lib/api-auth';
import type { NextRequest } from 'next/server';

export async function GET(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  try {
    const url = new URL(request.url);
    const page = parseInt(url.searchParams.get('page') || '1');
    const pageSize = parseInt(url.searchParams.get('pageSize') || '20');
    const skip = (page - 1) * pageSize;

    const search = url.searchParams.get('search');
    const isActive = url.searchParams.get('isActive');

    const where: Record<string, unknown> = {};
    if (search) {
      where.OR = [
        { name: { contains: search } },
        { phone: { contains: search } },
        { email: { contains: search } },
      ];
    }
    if (isActive !== null && isActive !== undefined) {
      where.isActive = isActive === 'true';
    }

    const [items, total] = await Promise.all([
      db.parent.findMany({
        where,
        take: pageSize,
        skip,
        orderBy: { createdAt: 'desc' },
      }),
      db.parent.count({ where }),
    ]);

    return NextResponse.json({ parents: items, total, page, pageSize, totalPages: Math.ceil(total / pageSize) });
  } catch (error) {
    console.error('GET /api/parents error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء جلب أولياء الأمور' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  const parsed = await safeParseBody(request);
  if (parsed instanceof NextResponse) return parsed;
  const body = parsed.body;

  try {
    if (!body.name || !body.name.trim()) {
      return NextResponse.json({ error: 'اسم ولي الأمر مطلوب' }, { status: 400 });
    }

    const parent = await db.parent.create({
      data: {
        name: body.name.trim(),
        phone: body.phone || null,
        email: body.email || null,
        relation: body.relation || 'father',
        studentIds: body.studentIds || null,
        isActive: body.isActive !== undefined ? body.isActive : true,
      },
    });

    return NextResponse.json(parent, { status: 201 });
  } catch (error) {
    console.error('POST /api/parents error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء إنشاء ولي الأمر' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  const parsed = await safeParseBody(request);
  if (parsed instanceof NextResponse) return parsed;
  const body = parsed.body;

  try {
    if (!body.id) {
      return NextResponse.json({ error: 'معرف ولي الأمر مطلوب' }, { status: 400 });
    }

    const existing = await db.parent.findUnique({ where: { id: body.id } });
    if (!existing) {
      return NextResponse.json({ error: 'ولي الأمر غير موجود' }, { status: 404 });
    }

    const updated = await db.parent.update({
      where: { id: body.id },
      data: {
        name: body.name !== undefined ? body.name.trim() : undefined,
        phone: body.phone !== undefined ? (body.phone || null) : undefined,
        email: body.email !== undefined ? (body.email || null) : undefined,
        relation: body.relation !== undefined ? body.relation : undefined,
        studentIds: body.studentIds !== undefined ? (body.studentIds || null) : undefined,
        isActive: body.isActive !== undefined ? body.isActive : undefined,
      },
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error('PUT /api/parents error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء تحديث ولي الأمر' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ error: 'معرف ولي الأمر مطلوب' }, { status: 400 });
    }

    await db.parent.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('DELETE /api/parents error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء حذف ولي الأمر' }, { status: 500 });
  }
}
