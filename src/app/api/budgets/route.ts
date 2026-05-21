import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
import { authenticateRequest, safeParseBody } from '@/lib/api-auth';
import { logAudit } from '@/lib/audit';
import type { NextRequest } from 'next/server';

export async function GET(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  try {
    const { searchParams } = new URL(request.url);
    const category = searchParams.get('category');
    const period = searchParams.get('period');
    const pageParam = searchParams.get('page');
    const pageSizeParam = searchParams.get('pageSize');

    const where: Record<string, unknown> = {};
    if (category) where.category = category;
    if (period) where.period = period;

    const hasPagination = pageParam !== null || pageSizeParam !== null;
    const page = Math.max(1, parseInt(pageParam || '1', 10) || 1);
    const pageSize = Math.max(1, parseInt(pageSizeParam || '20', 10) || 20);
    const skip = (page - 1) * pageSize;

    const total = await db.budget.count({ where });

    const budgets = await db.budget.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      ...(hasPagination ? { skip, take: pageSize } : {}),
    });

    if (hasPagination) {
      return NextResponse.json({ data: budgets, total, page, pageSize });
    }
    return NextResponse.json({ data: budgets, total });
  } catch (error) {
    console.error('GET /api/budgets error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء جلب الميزانيات' }, { status: 500 });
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
      return NextResponse.json({ error: 'عنوان الميزانية مطلوب' }, { status: 400 });
    }

    const amount = parseFloat(body.amount);
    if (isNaN(amount) || amount <= 0) {
      return NextResponse.json({ error: 'المبلغ يجب أن يكون رقماً صحيحاً أكبر من صفر' }, { status: 400 });
    }

    if (!body.period) {
      return NextResponse.json({ error: 'الفترة مطلوبة' }, { status: 400 });
    }

    const spent = parseFloat(body.spent ?? 0);
    if (isNaN(spent) || spent < 0) {
      return NextResponse.json({ error: 'المصروف يجب أن يكون رقماً صحيحاً' }, { status: 400 });
    }

    const budget = await db.budget.create({
      data: {
        title: body.title.trim(),
        amount,
        spent,
        category: body.category || 'general',
        period: body.period,
        description: body.description || null,
        notes: body.notes || null,
        createdBy: auth.user.userId,
      },
    });

    await logAudit({
      userId: auth.user.userId,
      userName: auth.user.username,
      action: 'create',
      entity: 'budget',
      entityId: budget.id,
      details: JSON.stringify({ title: budget.title, amount: budget.amount, period: budget.period }),
    });

    return NextResponse.json(budget, { status: 201 });
  } catch (error) {
    console.error('POST /api/budgets error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء إنشاء الميزانية' }, { status: 500 });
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
      return NextResponse.json({ error: 'معرف الميزانية مطلوب' }, { status: 400 });
    }

    const existing = await db.budget.findUnique({ where: { id: body.id } });
    if (!existing) {
      return NextResponse.json({ error: 'الميزانية غير موجودة' }, { status: 404 });
    }

    if (body.amount !== undefined) {
      const amount = parseFloat(body.amount);
      if (isNaN(amount) || amount <= 0) {
        return NextResponse.json({ error: 'المبلغ يجب أن يكون رقماً صحيحاً أكبر من صفر' }, { status: 400 });
      }
    }

    if (body.spent !== undefined) {
      const spent = parseFloat(body.spent);
      if (isNaN(spent) || spent < 0) {
        return NextResponse.json({ error: 'المصروف يجب أن يكون رقماً صحيحاً' }, { status: 400 });
      }
    }

    const updateData: Record<string, unknown> = {};
    if (body.title !== undefined) updateData.title = body.title.trim();
    if (body.amount !== undefined) updateData.amount = parseFloat(body.amount);
    if (body.spent !== undefined) updateData.spent = parseFloat(body.spent);
    if (body.category !== undefined) updateData.category = body.category;
    if (body.period !== undefined) updateData.period = body.period;
    if (body.description !== undefined) updateData.description = body.description || null;
    if (body.notes !== undefined) updateData.notes = body.notes || null;

    const updated = await db.budget.update({
      where: { id: body.id },
      data: updateData,
    });

    await logAudit({
      userId: auth.user.userId,
      userName: auth.user.username,
      action: 'update',
      entity: 'budget',
      entityId: updated.id,
      details: JSON.stringify({ changes: updateData }),
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error('PUT /api/budgets error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء تحديث الميزانية' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ error: 'معرف الميزانية مطلوب' }, { status: 400 });
    }

    const existing = await db.budget.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: 'الميزانية غير موجودة' }, { status: 404 });
    }

    await db.budget.delete({ where: { id } });

    await logAudit({
      userId: auth.user.userId,
      userName: auth.user.username,
      action: 'delete',
      entity: 'budget',
      entityId: id,
      details: JSON.stringify({ title: existing.title, amount: existing.amount }),
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('DELETE /api/budgets error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء حذف الميزانية' }, { status: 500 });
  }
}
