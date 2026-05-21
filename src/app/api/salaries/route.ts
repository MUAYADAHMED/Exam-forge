import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
import { authenticateRequest, safeParseBody } from '@/lib/api-auth';
import { logAudit } from '@/lib/audit';
import type { NextRequest } from 'next/server';

const VALID_STATUSES = ['pending', 'paid', 'cancelled'];

export async function GET(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const month = searchParams.get('month');
    const pageParam = searchParams.get('page');
    const pageSizeParam = searchParams.get('pageSize');

    const where: Record<string, unknown> = {};
    if (status) where.status = status;
    if (month) where.month = month;

    const hasPagination = pageParam !== null || pageSizeParam !== null;
    const page = Math.max(1, parseInt(pageParam || '1', 10) || 1);
    const pageSize = Math.max(1, parseInt(pageSizeParam || '20', 10) || 20);
    const skip = (page - 1) * pageSize;

    const total = await db.salary.count({ where });

    const salaries = await db.salary.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      ...(hasPagination ? { skip, take: pageSize } : {}),
    });

    if (hasPagination) {
      return NextResponse.json({ data: salaries, total, page, pageSize });
    }
    return NextResponse.json({ data: salaries, total });
  } catch (error) {
    console.error('GET /api/salaries error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء جلب الرواتب' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  const parsed = await safeParseBody(request);
  if (parsed instanceof NextResponse) return parsed;
  const body = parsed.body;

  try {
    if (!body.month) {
      return NextResponse.json({ error: 'الشهر مطلوب' }, { status: 400 });
    }

    const baseSalary = parseFloat(body.baseSalary);
    if (isNaN(baseSalary) || baseSalary < 0) {
      return NextResponse.json({ error: 'الراتب الأساسي يجب أن يكون رقماً صحيحاً' }, { status: 400 });
    }

    const allowances = parseFloat(body.allowances ?? 0);
    if (isNaN(allowances) || allowances < 0) {
      return NextResponse.json({ error: 'البدلات يجب أن تكون رقماً صحيحاً' }, { status: 400 });
    }

    const deductions = parseFloat(body.deductions ?? 0);
    if (isNaN(deductions) || deductions < 0) {
      return NextResponse.json({ error: 'الخصومات يجب أن تكون رقماً صحيحاً' }, { status: 400 });
    }

    const netSalary = parseFloat(body.netSalary ?? (baseSalary + allowances - deductions));
    if (isNaN(netSalary)) {
      return NextResponse.json({ error: 'صافي الراتب يجب أن يكون رقماً صحيحاً' }, { status: 400 });
    }

    if (body.status && !VALID_STATUSES.includes(body.status)) {
      return NextResponse.json({ error: 'حالة غير صالحة. القيم المسموحة: pending, paid, cancelled' }, { status: 400 });
    }

    const salary = await db.salary.create({
      data: {
        teacherId: body.teacherId || null,
        teacherName: body.teacherName || null,
        baseSalary,
        allowances,
        deductions,
        netSalary,
        month: body.month,
        status: body.status || 'pending',
        paidDate: body.paidDate || null,
        notes: body.notes || null,
        createdBy: auth.user.userId,
      },
    });

    await logAudit({
      userId: auth.user.userId,
      userName: auth.user.username,
      action: 'create',
      entity: 'salary',
      entityId: salary.id,
      details: JSON.stringify({ teacherName: salary.teacherName, month: salary.month, netSalary: salary.netSalary }),
    });

    return NextResponse.json(salary, { status: 201 });
  } catch (error) {
    console.error('POST /api/salaries error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء إنشاء سجل الراتب' }, { status: 500 });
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
      return NextResponse.json({ error: 'معرف سجل الراتب مطلوب' }, { status: 400 });
    }

    const existing = await db.salary.findUnique({ where: { id: body.id } });
    if (!existing) {
      return NextResponse.json({ error: 'سجل الراتب غير موجود' }, { status: 404 });
    }

    if (body.baseSalary !== undefined) {
      const baseSalary = parseFloat(body.baseSalary);
      if (isNaN(baseSalary) || baseSalary < 0) {
        return NextResponse.json({ error: 'الراتب الأساسي يجب أن يكون رقماً صحيحاً' }, { status: 400 });
      }
    }

    if (body.allowances !== undefined) {
      const allowances = parseFloat(body.allowances);
      if (isNaN(allowances) || allowances < 0) {
        return NextResponse.json({ error: 'البدلات يجب أن تكون رقماً صحيحاً' }, { status: 400 });
      }
    }

    if (body.deductions !== undefined) {
      const deductions = parseFloat(body.deductions);
      if (isNaN(deductions) || deductions < 0) {
        return NextResponse.json({ error: 'الخصومات يجب أن تكون رقماً صحيحاً' }, { status: 400 });
      }
    }

    if (body.netSalary !== undefined) {
      const netSalary = parseFloat(body.netSalary);
      if (isNaN(netSalary)) {
        return NextResponse.json({ error: 'صافي الراتب يجب أن يكون رقماً صحيحاً' }, { status: 400 });
      }
    }

    if (body.status && !VALID_STATUSES.includes(body.status)) {
      return NextResponse.json({ error: 'حالة غير صالحة. القيم المسموحة: pending, paid, cancelled' }, { status: 400 });
    }

    const updateData: Record<string, unknown> = {};
    if (body.teacherId !== undefined) updateData.teacherId = body.teacherId || null;
    if (body.teacherName !== undefined) updateData.teacherName = body.teacherName || null;
    if (body.baseSalary !== undefined) updateData.baseSalary = parseFloat(body.baseSalary);
    if (body.allowances !== undefined) updateData.allowances = parseFloat(body.allowances);
    if (body.deductions !== undefined) updateData.deductions = parseFloat(body.deductions);
    if (body.netSalary !== undefined) updateData.netSalary = parseFloat(body.netSalary);
    if (body.month !== undefined) updateData.month = body.month;
    if (body.status !== undefined) updateData.status = body.status;
    if (body.paidDate !== undefined) updateData.paidDate = body.paidDate || null;
    if (body.notes !== undefined) updateData.notes = body.notes || null;

    const updated = await db.salary.update({
      where: { id: body.id },
      data: updateData,
    });

    await logAudit({
      userId: auth.user.userId,
      userName: auth.user.username,
      action: 'update',
      entity: 'salary',
      entityId: updated.id,
      details: JSON.stringify({ changes: updateData }),
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error('PUT /api/salaries error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء تحديث سجل الراتب' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ error: 'معرف سجل الراتب مطلوب' }, { status: 400 });
    }

    const existing = await db.salary.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: 'سجل الراتب غير موجود' }, { status: 404 });
    }

    await db.salary.delete({ where: { id } });

    await logAudit({
      userId: auth.user.userId,
      userName: auth.user.username,
      action: 'delete',
      entity: 'salary',
      entityId: id,
      details: JSON.stringify({ teacherName: existing.teacherName, month: existing.month }),
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('DELETE /api/salaries error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء حذف سجل الراتب' }, { status: 500 });
  }
}
