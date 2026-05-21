import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
import { authenticateRequest, safeParseBody } from '@/lib/api-auth';
import { logAudit } from '@/lib/audit';
import type { NextRequest } from 'next/server';

const VALID_STATUSES = ['expected', 'received', 'cancelled'];

export async function GET(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const category = searchParams.get('category');
    const pageParam = searchParams.get('page');
    const pageSizeParam = searchParams.get('pageSize');

    const where: Record<string, unknown> = {};
    if (status) where.status = status;
    if (category) where.category = category;

    const hasPagination = pageParam !== null || pageSizeParam !== null;
    const page = Math.max(1, parseInt(pageParam || '1', 10) || 1);
    const pageSize = Math.max(1, parseInt(pageSizeParam || '20', 10) || 20);
    const skip = (page - 1) * pageSize;

    const total = await db.income.count({ where });

    const incomes = await db.income.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      ...(hasPagination ? { skip, take: pageSize } : {}),
    });

    if (hasPagination) {
      return NextResponse.json({ data: incomes, total, page, pageSize });
    }
    return NextResponse.json({ data: incomes, total });
  } catch (error) {
    console.error('GET /api/incomes error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء جلب الإيرادات' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  const parsed = await safeParseBody(request);
  if (parsed instanceof NextResponse) return parsed;
  const body = parsed.body;

  try {
    if (!body.title || !body.title.trim()) {
      return NextResponse.json({ error: 'عنوان الإيراد مطلوب' }, { status: 400 });
    }

    const amount = parseFloat(body.amount);
    if (isNaN(amount) || amount <= 0) {
      return NextResponse.json({ error: 'المبلغ يجب أن يكون رقماً صحيحاً أكبر من صفر' }, { status: 400 });
    }

    if (!body.date) {
      return NextResponse.json({ error: 'التاريخ مطلوب' }, { status: 400 });
    }

    if (body.status && !VALID_STATUSES.includes(body.status)) {
      return NextResponse.json({ error: 'حالة غير صالحة. القيم المسموحة: expected, received, cancelled' }, { status: 400 });
    }

    const income = await db.income.create({
      data: {
        title: body.title.trim(),
        amount,
        category: body.category || 'tuition',
        date: body.date,
        description: body.description || null,
        status: body.status || 'expected',
        receivedBy: body.receivedBy || null,
        receiptUrl: body.receiptUrl || null,
        createdBy: auth.user.userId,
        notes: body.notes || null,
      },
    });

    await logAudit({
      userId: auth.user.userId,
      userName: auth.user.username,
      action: 'create',
      entity: 'income',
      entityId: income.id,
      details: JSON.stringify({ title: income.title, amount: income.amount }),
    });

    return NextResponse.json(income, { status: 201 });
  } catch (error) {
    console.error('POST /api/incomes error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء إنشاء الإيراد' }, { status: 500 });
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
      return NextResponse.json({ error: 'معرف الإيراد مطلوب' }, { status: 400 });
    }

    const existing = await db.income.findUnique({ where: { id: body.id } });
    if (!existing) {
      return NextResponse.json({ error: 'الإيراد غير موجود' }, { status: 404 });
    }

    if (body.amount !== undefined) {
      const amount = parseFloat(body.amount);
      if (isNaN(amount) || amount <= 0) {
        return NextResponse.json({ error: 'المبلغ يجب أن يكون رقماً صحيحاً أكبر من صفر' }, { status: 400 });
      }
    }

    if (body.status && !VALID_STATUSES.includes(body.status)) {
      return NextResponse.json({ error: 'حالة غير صالحة. القيم المسموحة: expected, received, cancelled' }, { status: 400 });
    }

    const updateData: Record<string, unknown> = {};
    if (body.title !== undefined) updateData.title = body.title.trim();
    if (body.amount !== undefined) updateData.amount = parseFloat(body.amount);
    if (body.category !== undefined) updateData.category = body.category;
    if (body.date !== undefined) updateData.date = body.date;
    if (body.description !== undefined) updateData.description = body.description || null;
    if (body.status !== undefined) updateData.status = body.status;
    if (body.receivedBy !== undefined) updateData.receivedBy = body.receivedBy || null;
    if (body.receiptUrl !== undefined) updateData.receiptUrl = body.receiptUrl || null;
    if (body.notes !== undefined) updateData.notes = body.notes || null;

    const updated = await db.income.update({
      where: { id: body.id },
      data: updateData,
    });

    await logAudit({
      userId: auth.user.userId,
      userName: auth.user.username,
      action: 'update',
      entity: 'income',
      entityId: updated.id,
      details: JSON.stringify({ changes: updateData }),
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error('PUT /api/incomes error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء تحديث الإيراد' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ error: 'معرف الإيراد مطلوب' }, { status: 400 });
    }

    const existing = await db.income.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: 'الإيراد غير موجود' }, { status: 404 });
    }

    await db.income.delete({ where: { id } });

    await logAudit({
      userId: auth.user.userId,
      userName: auth.user.username,
      action: 'delete',
      entity: 'income',
      entityId: id,
      details: JSON.stringify({ title: existing.title, amount: existing.amount }),
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('DELETE /api/incomes error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء حذف الإيراد' }, { status: 500 });
  }
}
