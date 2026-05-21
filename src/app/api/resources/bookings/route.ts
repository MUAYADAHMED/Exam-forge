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

    const resourceId = url.searchParams.get('resourceId');
    const date = url.searchParams.get('date');
    const status = url.searchParams.get('status');

    const where: Record<string, unknown> = {};
    if (resourceId) where.resourceId = resourceId;
    if (date) where.date = date;
    if (status) where.status = status;

    const [items, total] = await Promise.all([
      db.resourceBooking.findMany({
        where,
        take: pageSize,
        skip,
        orderBy: { createdAt: 'desc' },
        include: {
          resource: { select: { id: true, name: true, type: true } },
        },
      }),
      db.resourceBooking.count({ where }),
    ]);

    return NextResponse.json({ data: items, total, page, pageSize, totalPages: Math.ceil(total / pageSize) });
  } catch (error) {
    console.error('GET /api/resources/bookings error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء جلب الحجوزات' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  const parsed = await safeParseBody(request);
  if (parsed instanceof NextResponse) return parsed;
  const body = parsed.body;

  try {
    if (!body.resourceId) {
      return NextResponse.json({ error: 'معرف المورد مطلوب' }, { status: 400 });
    }
    if (!body.date) {
      return NextResponse.json({ error: 'التاريخ مطلوب' }, { status: 400 });
    }
    if (!body.startTime || !body.endTime) {
      return NextResponse.json({ error: 'وقت البداية والنهاية مطلوبان' }, { status: 400 });
    }

    const resource = await db.resource.findUnique({ where: { id: body.resourceId } });
    if (!resource) {
      return NextResponse.json({ error: 'المورد غير موجود' }, { status: 404 });
    }

    // Check for time conflicts
    const conflicting = await db.resourceBooking.findFirst({
      where: {
        resourceId: body.resourceId,
        date: body.date,
        status: 'confirmed',
        OR: [
          {
            startTime: { lte: body.endTime },
            endTime: { gte: body.startTime },
          },
        ],
      },
    });

    if (conflicting) {
      return NextResponse.json({ error: 'يوجد تعارض في الوقت مع حجز آخر' }, { status: 409 });
    }

    const booking = await db.resourceBooking.create({
      data: {
        resourceId: body.resourceId,
        userId: auth.user.userId,
        userName: auth.user.displayName || auth.user.username,
        date: body.date,
        startTime: body.startTime,
        endTime: body.endTime,
        purpose: body.purpose || null,
        status: body.status || 'confirmed',
      },
      include: {
        resource: { select: { id: true, name: true, type: true } },
      },
    });

    return NextResponse.json(booking, { status: 201 });
  } catch (error) {
    console.error('POST /api/resources/bookings error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء إنشاء الحجز' }, { status: 500 });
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
      return NextResponse.json({ error: 'معرف الحجز مطلوب' }, { status: 400 });
    }

    const existing = await db.resourceBooking.findUnique({ where: { id: body.id } });
    if (!existing) {
      return NextResponse.json({ error: 'الحجز غير موجود' }, { status: 404 });
    }

    const updateData: Record<string, unknown> = {};
    if (body.date !== undefined) updateData.date = body.date;
    if (body.startTime !== undefined) updateData.startTime = body.startTime;
    if (body.endTime !== undefined) updateData.endTime = body.endTime;
    if (body.purpose !== undefined) updateData.purpose = body.purpose || null;
    if (body.status !== undefined) updateData.status = body.status;

    const updated = await db.resourceBooking.update({
      where: { id: body.id },
      data: updateData,
      include: {
        resource: { select: { id: true, name: true, type: true } },
      },
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error('PUT /api/resources/bookings error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء تحديث الحجز' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ error: 'معرف الحجز مطلوب' }, { status: 400 });
    }

    await db.resourceBooking.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('DELETE /api/resources/bookings error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء حذف الحجز' }, { status: 500 });
  }
}
