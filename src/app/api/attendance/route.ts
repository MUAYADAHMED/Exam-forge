import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
import { authenticateRequest, safeParseBody } from '@/lib/api-auth';
import type { NextRequest } from 'next/server';

export async function GET(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  try {
    const { searchParams } = new URL(request.url);
    const grade = searchParams.get('grade');
    const date = searchParams.get('date');
    const studentId = searchParams.get('studentId');
    const stats = searchParams.get('stats');

    if (stats === 'true' && grade) {
      const records = await db.attendance.findMany({
        where: { grade },
      });

      const total = records.length;
      const present = records.filter((r) => r.status === 'present').length;
      const absent = records.filter((r) => r.status === 'absent').length;
      const late = records.filter((r) => r.status === 'late').length;
      const excused = records.filter((r) => r.status === 'excused').length;

      return NextResponse.json({
        total,
        present,
        absent,
        late,
        excused,
        presentPercent: total > 0 ? Math.round((present / total) * 100) : 0,
        absentPercent: total > 0 ? Math.round((absent / total) * 100) : 0,
        latePercent: total > 0 ? Math.round((late / total) * 100) : 0,
        excusedPercent: total > 0 ? Math.round((excused / total) * 100) : 0,
      });
    }

    const where: Record<string, unknown> = {};
    if (grade) where.grade = grade;
    if (date) where.date = date;
    if (studentId) where.studentId = studentId;

    const pageParam = searchParams.get('page');
    const limitParam = searchParams.get('limit');
    const hasPagination = pageParam !== null || limitParam !== null;
    const page = Math.max(1, parseInt(pageParam || '1', 10) || 1);
    const limit = Math.max(1, parseInt(limitParam || '50', 10) || 50);
    const skip = (page - 1) * limit;

    const total = await db.attendance.count({ where });

    const records = await db.attendance.findMany({
      where,
      orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
      ...(hasPagination ? { skip, take: limit } : {}),
    });

    if (hasPagination) {
      return NextResponse.json({ data: records, total, page, totalPages: Math.ceil(total / limit) });
    }
    return NextResponse.json({ data: records, total });
  } catch (error) {
    console.error('GET /api/attendance error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء جلب بيانات الحضور' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  const parsed = await safeParseBody(request);
  if (parsed instanceof NextResponse) return parsed;
  const body = parsed.body;

  try {
    const records = Array.isArray(body) ? body : [body];

    if (records.length === 0) {
      return NextResponse.json({ error: 'لا توجد بيانات حضور' }, { status: 400 });
    }

    // Batch operations: first delete existing records in bulk, then create all new records
    const validRecords = records.filter((r: any) => r.studentName && r.date);
    if (validRecords.length === 0) {
      return NextResponse.json({ error: 'لا توجد بيانات حضور صالحة' }, { status: 400 });
    }

    // Collect unique date/grade/section combinations for batch delete
    const deleteKeys = new Set<string>();
    for (const record of validRecords) {
      const key = JSON.stringify({ date: record.date, grade: record.grade || null, section: record.section || null });
      deleteKeys.add(key);
    }

    // Batch delete existing records for each date/grade/section combination
    for (const key of deleteKeys) {
      const { date, grade, section } = JSON.parse(key);
      const deleteWhere: Record<string, unknown> = { date };
      if (grade) deleteWhere.grade = grade;
      if (section) deleteWhere.section = section;
      await db.attendance.deleteMany({ where: deleteWhere });
    }

    // Batch create all records
    const results = await db.attendance.createMany({
      data: validRecords.map((record: any) => ({
        studentId: record.studentId || null,
        studentName: record.studentName,
        grade: record.grade || null,
        section: record.section || null,
        date: record.date,
        status: record.status || 'present',
        teacherId: record.teacherId || null,
        notes: record.notes || null,
      })),
    });

    return NextResponse.json({ count: results.count });
  } catch (error) {
    console.error('POST /api/attendance error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء تسجيل الحضور' }, { status: 500 });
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

    const existing = await db.attendance.findUnique({ where: { id: body.id } });
    if (!existing) {
      return NextResponse.json({ error: 'سجل الحضور غير موجود' }, { status: 404 });
    }

    const updated = await db.attendance.update({
      where: { id: body.id },
      data: {
        status: body.status ?? existing.status,
        notes: body.notes !== undefined ? (body.notes || null) : existing.notes,
      },
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error('PUT /api/attendance error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء تحديث سجل الحضور' }, { status: 500 });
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

    await db.attendance.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('DELETE /api/attendance error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء حذف سجل الحضور' }, { status: 500 });
  }
}
