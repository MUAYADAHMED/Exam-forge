import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { authenticateRequest, safeParseBody } from '@/lib/api-auth';

// PUT: Update class section
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  const parsed = await safeParseBody(request);
  if (parsed instanceof NextResponse) return parsed;
  const body = parsed.body;

  try {
    const { id } = await params;
    const { name, grade, sectionType, capacity, isActive } = body;

    const existing = await db.classSection.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: 'القسم غير موجود' }, { status: 404 });
    }

    const cls = await db.classSection.update({
      where: { id },
      data: {
        ...(name && { name: name.trim() }),
        ...(grade && { grade: grade.trim() }),
        ...(sectionType !== undefined && { sectionType: sectionType?.trim() || null }),
        ...(capacity !== undefined && { capacity: capacity ? parseInt(capacity) : null }),
        ...(isActive !== undefined && { isActive }),
      },
    });

    return NextResponse.json(cls);
  } catch (error) {
    console.error('Error updating class section:', error);
    return NextResponse.json({ error: 'فشل في تحديث القسم' }, { status: 500 });
  }
}

// DELETE: Remove class section (check if students are enrolled first)
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  try {
    const { id } = await params;

    const cls = await db.classSection.findUnique({
      where: { id },
      include: {
        _count: { select: { students: true } },
      },
    });

    if (!cls) {
      return NextResponse.json({ error: 'القسم غير موجود' }, { status: 404 });
    }

    if (cls._count.students > 0) {
      return NextResponse.json(
        { error: `لا يمكن حذف القسم - يوجد ${cls._count.students} طالب مسجل فيه` },
        { status: 400 }
      );
    }

    await db.classSection.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting class section:', error);
    return NextResponse.json({ error: 'فشل في حذف القسم' }, { status: 500 });
  }
}
