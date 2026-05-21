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

    const type = url.searchParams.get('type');
    const isActive = url.searchParams.get('isActive');

    const where: Record<string, unknown> = {};
    if (type) where.type = type;
    if (isActive !== null && isActive !== undefined) {
      where.isActive = isActive === 'true';
    }

    const [items, total] = await Promise.all([
      db.resource.findMany({
        where,
        take: pageSize,
        skip,
        orderBy: { createdAt: 'desc' },
        include: {
          _count: { select: { bookings: true } },
        },
      }),
      db.resource.count({ where }),
    ]);

    return NextResponse.json({ data: items, total, page, pageSize, totalPages: Math.ceil(total / pageSize) });
  } catch (error) {
    console.error('GET /api/resources error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء جلب الموارد' }, { status: 500 });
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
      return NextResponse.json({ error: 'اسم المورد مطلوب' }, { status: 400 });
    }

    const resource = await db.resource.create({
      data: {
        name: body.name.trim(),
        type: body.type || 'room',
        location: body.location || null,
        capacity: body.capacity ? parseInt(body.capacity) : null,
        description: body.description || null,
        isActive: body.isActive !== undefined ? body.isActive : true,
      },
    });

    return NextResponse.json(resource, { status: 201 });
  } catch (error) {
    console.error('POST /api/resources error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء إنشاء المورد' }, { status: 500 });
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
      return NextResponse.json({ error: 'معرف المورد مطلوب' }, { status: 400 });
    }

    const existing = await db.resource.findUnique({ where: { id: body.id } });
    if (!existing) {
      return NextResponse.json({ error: 'المورد غير موجود' }, { status: 404 });
    }

    const updated = await db.resource.update({
      where: { id: body.id },
      data: {
        name: body.name !== undefined ? body.name.trim() : undefined,
        type: body.type !== undefined ? body.type : undefined,
        location: body.location !== undefined ? (body.location || null) : undefined,
        capacity: body.capacity !== undefined ? (body.capacity ? parseInt(body.capacity) : null) : undefined,
        description: body.description !== undefined ? (body.description || null) : undefined,
        isActive: body.isActive !== undefined ? body.isActive : undefined,
      },
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error('PUT /api/resources error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء تحديث المورد' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ error: 'معرف المورد مطلوب' }, { status: 400 });
    }

    await db.resource.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('DELETE /api/resources error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء حذف المورد' }, { status: 500 });
  }
}
