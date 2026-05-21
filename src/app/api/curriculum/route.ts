import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET: List curriculum topics, optionally filter by subjectId and/or grade
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const subjectId = searchParams.get('subjectId');
    const grade = searchParams.get('grade');

    const where: Record<string, unknown> = {};
    if (subjectId) where.subjectId = subjectId;
    if (grade) where.grade = grade;

    const topics = await db.curriculumTopic.findMany({
      where: Object.keys(where).length > 0 ? where : undefined,
      orderBy: [
        { unit: 'asc' },
        { orderIndex: 'asc' },
      ],
      include: {
        subject: {
          select: { id: true, name: true },
        },
      },
    });

    return NextResponse.json(topics);
  } catch (error) {
    console.error('Error fetching curriculum topics:', error);
    return NextResponse.json({ error: 'فشل في تحميل المنهج' }, { status: 500 });
  }
}

// POST: Create a new curriculum topic
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { subjectId, grade, unit, title, description, orderIndex } = body;

    if (!subjectId || !grade || !title?.trim()) {
      return NextResponse.json(
        { error: 'يرجى توفير المادة والصف وعنوان الدرس' },
        { status: 400 }
      );
    }

    const topic = await db.curriculumTopic.create({
      data: {
        subjectId,
        grade: grade.trim(),
        unit: unit?.trim() || null,
        title: title.trim(),
        description: description?.trim() || null,
        orderIndex: orderIndex ?? 0,
      },
    });

    return NextResponse.json(topic, { status: 201 });
  } catch (error) {
    console.error('Error creating curriculum topic:', error);
    return NextResponse.json({ error: 'فشل في إضافة الدرس' }, { status: 500 });
  }
}

// PUT: Update a curriculum topic
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, subjectId, grade, unit, title, description, orderIndex } = body;

    if (!id) {
      return NextResponse.json({ error: 'يرجى تحديد الدرس' }, { status: 400 });
    }

    const existing = await db.curriculumTopic.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: 'الدرس غير موجود' }, { status: 404 });
    }

    const topic = await db.curriculumTopic.update({
      where: { id },
      data: {
        ...(subjectId !== undefined && { subjectId }),
        ...(grade !== undefined && { grade: grade.trim() }),
        ...(unit !== undefined && { unit: unit?.trim() || null }),
        ...(title !== undefined && { title: title.trim() }),
        ...(description !== undefined && { description: description?.trim() || null }),
        ...(orderIndex !== undefined && { orderIndex }),
      },
    });

    return NextResponse.json(topic);
  } catch (error) {
    console.error('Error updating curriculum topic:', error);
    return NextResponse.json({ error: 'فشل في تحديث الدرس' }, { status: 500 });
  }
}

// DELETE: Delete a curriculum topic
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'يرجى تحديد الدرس' }, { status: 400 });
    }

    await db.curriculumTopic.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting curriculum topic:', error);
    return NextResponse.json({ error: 'فشل في حذف الدرس' }, { status: 500 });
  }
}
