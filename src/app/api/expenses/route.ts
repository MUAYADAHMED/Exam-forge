import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
import { authenticateRequest, safeParseBody } from '@/lib/api-auth';
import { logAudit } from '@/lib/audit';
import type { NextRequest } from 'next/server';

const VALID_STATUSES = ['pending', 'approved', 'paid', 'cancelled'];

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

    const total = await db.expense.count({ where });

    const expenses = await db.expense.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      ...(hasPagination ? { skip, take: pageSize } : {}),
    });

    if (hasPagination) {
      return NextResponse.json({ data: expenses, total, page, pageSize });
    }
    return NextResponse.json({ data: expenses, total });
  } catch (error) {
    console.error('GET /api/expenses error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء جلب المصروفات' }, { status: 500 });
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
      return NextResponse.json({ error: 'عنوان المصروف مطلوب' }, { status: 400 });
    }

    const amount = parseFloat(body.amount);
    if (isNaN(amount) || amount <= 0) {
      return NextResponse.json({ error: 'المبلغ يجب أن يكون رقماً صحيحاً أكبر من صفر' }, { status: 400 });
    }

    if (!body.date) {
      return NextResponse.json({ error: 'التاريخ مطلوب' }, { status: 400 });
    }

    if (body.status && !VALID_STATUSES.includes(body.status)) {
      return NextResponse.json({ error: 'حالة غير صالحة. القيم المسموحة: pending, approved, paid, cancelled' }, { status: 400 });
    }

    const expense = await db.expense.create({
      data: {
        title: body.title.trim(),
        amount,
        category: body.category || 'general',
        date: body.date,
        description: body.description || null,
        status: body.status || 'pending',
        paidBy: body.paidBy || null,
        receiptUrl: body.receiptUrl || null,
        createdBy: auth.user.userId,
        notes: body.notes || null,
      },
    });

    await logAudit({
      userId: auth.user.userId,
      userName: auth.user.username,
      action: 'create',
      entity: 'expense',
      entityId: expense.id,
      details: JSON.stringify({ title: expense.title, amount: expense.amount }),
    });

    return NextResponse.json(expense, { status: 201 });
  } catch (error) {
    console.error('POST /api/expenses error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء إنشاء المصروف' }, { status: 500 });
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
      return NextResponse.json({ error: 'معرف المصروف مطلوب' }, { status: 400 });
    }

    const existing = await db.expense.findUnique({ where: { id: body.id } });
    if (!existing) {
      return NextResponse.json({ error: 'المصروف غير موجود' }, { status: 404 });
    }

    if (body.amount !== undefined) {
      const amount = parseFloat(body.amount);
      if (isNaN(amount) || amount <= 0) {
        return NextResponse.json({ error: 'المبلغ يجب أن يكون رقماً صحيحاً أكبر من صفر' }, { status: 400 });
      }
    }

    if (body.status && !VALID_STATUSES.includes(body.status)) {
      return NextResponse.json({ error: 'حالة غير صالحة. القيم المسموحة: pending, approved, paid, cancelled' }, { status: 400 });
    }

    const updateData: Record<string, unknown> = {};
    if (body.title !== undefined) updateData.title = body.title.trim();
    if (body.amount !== undefined) updateData.amount = parseFloat(body.amount);
    if (body.category !== undefined) updateData.category = body.category;
    if (body.date !== undefined) updateData.date = body.date;
    if (body.description !== undefined) updateData.description = body.description || null;
    if (body.status !== undefined) updateData.status = body.status;
    if (body.paidBy !== undefined) updateData.paidBy = body.paidBy || null;
    if (body.receiptUrl !== undefined) updateData.receiptUrl = body.receiptUrl || null;
    if (body.notes !== undefined) updateData.notes = body.notes || null;

    const updated = await db.expense.update({
      where: { id: body.id },
      data: updateData,
    });

    await logAudit({
      userId: auth.user.userId,
      userName: auth.user.username,
      action: 'update',
      entity: 'expense',
      entityId: updated.id,
      details: JSON.stringify({ changes: updateData }),
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error('PUT /api/expenses error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء تحديث المصروف' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ error: 'معرف المصروف مطلوب' }, { status: 400 });
    }

    const existing = await db.expense.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: 'المصروف غير موجود' }, { status: 404 });
    }

    await db.expense.delete({ where: { id } });

    await logAudit({
      userId: auth.user.userId,
      userName: auth.user.username,
      action: 'delete',
      entity: 'expense',
      entityId: id,
      details: JSON.stringify({ title: existing.title, amount: existing.amount }),
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('DELETE /api/expenses error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء حذف المصروف' }, { status: 500 });
  }
}
