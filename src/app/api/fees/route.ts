import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
import { authenticateRequest, safeParseBody } from '@/lib/api-auth';
import type { NextRequest } from 'next/server';

export async function GET(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const grade = searchParams.get('grade');
    const semester = searchParams.get('semester');
    const stats = searchParams.get('stats');

    if (stats === 'true') {
      const where: Record<string, unknown> = {};
      if (grade) where.grade = grade;
      if (semester) where.semester = semester;

      const payments = await db.feePayment.findMany({ where });

      const totalAmount = payments.reduce((s, p) => s + p.amount, 0);
      const totalPaid = payments.reduce((s, p) => s + p.paidAmount, 0);
      const pendingAmount = totalAmount - totalPaid;

      const pendingCount = payments.filter((p) => p.status === 'pending' || p.status === 'partial').length;
      const paidCount = payments.filter((p) => p.status === 'paid').length;

      return NextResponse.json({
        total: Math.round(totalAmount * 100) / 100,
        collected: Math.round(totalPaid * 100) / 100,
        pending: Math.round(pendingAmount * 100) / 100,
        totalPayments: payments.length,
        paidCount,
        pendingCount,
      });
    }

    const where: Record<string, unknown> = {};
    if (status) where.status = status;
    if (grade) where.grade = grade;
    if (semester) where.semester = semester;

    const pageParam = searchParams.get('page');
    const limitParam = searchParams.get('limit');
    const hasPagination = pageParam !== null || limitParam !== null;
    const page = Math.max(1, parseInt(pageParam || '1', 10) || 1);
    const limit = Math.max(1, parseInt(limitParam || '50', 10) || 50);
    const skip = (page - 1) * limit;

    const total = await db.feePayment.count({ where });

    const payments = await db.feePayment.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      ...(hasPagination ? { skip, take: limit } : {}),
    });

    if (hasPagination) {
      return NextResponse.json({ data: payments, total, page, totalPages: Math.ceil(total / limit) });
    }
    return NextResponse.json({ data: payments, total });
  } catch (error) {
    console.error('GET /api/fees error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء جلب بيانات الرسوم' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  const parsed = await safeParseBody(request);
  if (parsed instanceof NextResponse) return parsed;
  const body = parsed.body;

  try {
    if (!body.amount) {
      return NextResponse.json({ error: 'المبلغ مطلوب' }, { status: 400 });
    }

    const paidAmount = body.paidAmount || 0;
    let status = 'pending';
    if (paidAmount >= body.amount) status = 'paid';
    else if (paidAmount > 0) status = 'partial';

    const payment = await db.feePayment.create({
      data: {
        studentId: body.studentId || null,
        studentName: body.studentName || null,
        grade: body.grade || null,
        amount: body.amount,
        paidAmount,
        status,
        semester: body.semester || null,
        paymentDate: body.paymentDate || null,
        paymentMethod: body.paymentMethod || null,
        receiptNumber: body.receiptNumber || null,
        notes: body.notes || null,
      },
    });

    return NextResponse.json(payment);
  } catch (error) {
    console.error('POST /api/fees error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء إنشاء سجل الدفعة' }, { status: 500 });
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
      return NextResponse.json({ error: 'معرف السجل مطلوب' }, { status: 400 });
    }

    const existing = await db.feePayment.findUnique({ where: { id: body.id } });
    if (!existing) {
      return NextResponse.json({ error: 'سجل الدفعة غير موجود' }, { status: 404 });
    }

    const paidAmount = body.paidAmount !== undefined ? body.paidAmount : existing.paidAmount;
    const amount = body.amount !== undefined ? body.amount : existing.amount;
    let status = body.status ?? existing.status;
    if (paidAmount >= amount) status = 'paid';
    else if (paidAmount > 0) status = 'partial';
    else status = 'pending';

    const updated = await db.feePayment.update({
      where: { id: body.id },
      data: {
        studentName: body.studentName ?? existing.studentName,
        grade: body.grade !== undefined ? (body.grade || null) : existing.grade,
        amount,
        paidAmount,
        status,
        semester: body.semester !== undefined ? (body.semester || null) : existing.semester,
        paymentDate: body.paymentDate !== undefined ? (body.paymentDate || null) : existing.paymentDate,
        paymentMethod: body.paymentMethod !== undefined ? (body.paymentMethod || null) : existing.paymentMethod,
        receiptNumber: body.receiptNumber !== undefined ? (body.receiptNumber || null) : existing.receiptNumber,
        notes: body.notes !== undefined ? (body.notes || null) : existing.notes,
      },
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error('PUT /api/fees error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء تحديث سجل الدفعة' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ error: 'معرف السجل مطلوب' }, { status: 400 });
    }

    await db.feePayment.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('DELETE /api/fees error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء حذف سجل الدفعة' }, { status: 500 });
  }
}
