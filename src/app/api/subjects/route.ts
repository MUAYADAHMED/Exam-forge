import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { authenticateRequest, safeParseBody } from '@/lib/api-auth';

// GET: List all subjects, optionally filter by grade, include children tree
export async function GET(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  try {
    const { searchParams } = new URL(request.url);
    const grade = searchParams.get('grade');
    const includeChildren = searchParams.get('includeChildren') === 'true';

    const subjects = await db.schoolSubject.findMany({
      orderBy: { orderIndex: 'asc' },
      include: {
        ...(includeChildren
          ? {
              children: {
                orderBy: { orderIndex: 'asc' },
                include: {
                  _count: {
                    select: { topics: true, materials: true },
                  },
                },
              },
            }
          : {}),
        _count: {
          select: { topics: true, materials: true, children: true },
        },
      },
    });

    // Filter by grade in JSON array (SQLite doesn't have native JSON search)
    // Only filter top-level subjects (those without parentId)
    let filtered = subjects.filter((s) => {
      try {
        const grades: string[] = JSON.parse(s.grades);
        return !grade || grades.includes(grade);
      } catch {
        return !grade;
      }
    });

    // When filtering by grade, exclude children (they belong to their parent)
    if (grade) {
      filtered = filtered.filter((s) => !s.parentId);
    }

    // Build tree structure if includeChildren and grade filter
    if (includeChildren && grade) {
      // Return only top-level subjects with their children filtered by grade
      const tree = filtered.map((subject) => {
        // Children are already included in the query, but may not be filtered by grade
        // Since children inherit parent's grade scope, include them as-is
        return subject;
      });
      return NextResponse.json(tree);
    }

    return NextResponse.json(filtered);
  } catch (error) {
    console.error('Error fetching subjects:', error);
    return NextResponse.json({ error: 'فشل في تحميل المواد' }, { status: 500 });
  }
}

// POST: Create a new subject
export async function POST(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  const parsed = await safeParseBody(request);
  if (parsed instanceof NextResponse) return parsed;
  const body = parsed.body;

  try {
    const { name, nameEn, grades, isCore, orderIndex, parentId, hasSubSubjects } = body;

    if (!name || !grades || !Array.isArray(grades) || grades.length === 0) {
      return NextResponse.json({ error: 'يرجى توفير اسم المادة وصف واحد على الأقل' }, { status: 400 });
    }

    // If parentId is provided, verify the parent exists
    if (parentId) {
      const parent = await db.schoolSubject.findUnique({ where: { id: parentId } });
      if (!parent) {
        return NextResponse.json({ error: 'المادة الأم غير موجودة' }, { status: 400 });
      }
    }

    const subject = await db.schoolSubject.create({
      data: {
        name: name.trim(),
        nameEn: nameEn?.trim() || null,
        grades: JSON.stringify(grades),
        isCore: isCore ?? true,
        orderIndex: orderIndex ?? 0,
        parentId: parentId || null,
        hasSubSubjects: hasSubSubjects ?? false,
      },
      include: {
        parent: true,
        children: true,
      },
    });

    return NextResponse.json(subject, { status: 201 });
  } catch (error) {
    console.error('Error creating subject:', error);
    return NextResponse.json({ error: 'فشل في إنشاء المادة' }, { status: 500 });
  }
}

// PUT: Update a subject
export async function PUT(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  const parsed = await safeParseBody(request);
  if (parsed instanceof NextResponse) return parsed;
  const body = parsed.body;

  try {
    const { id, name, nameEn, grades, isCore, orderIndex, parentId, hasSubSubjects } = body;

    if (!id) {
      return NextResponse.json({ error: 'يرجى تحديد المادة' }, { status: 400 });
    }

    const existing = await db.schoolSubject.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: 'المادة غير موجودة' }, { status: 404 });
    }

    // If parentId is being changed, verify the new parent exists
    if (parentId !== undefined && parentId !== null) {
      // Prevent circular reference
      if (parentId === id) {
        return NextResponse.json({ error: 'لا يمكن أن تكون المادة أمًا لنفسها' }, { status: 400 });
      }
      const parent = await db.schoolSubject.findUnique({ where: { id: parentId } });
      if (!parent) {
        return NextResponse.json({ error: 'المادة الأم غير موجودة' }, { status: 400 });
      }
    }

    const subject = await db.schoolSubject.update({
      where: { id },
      data: {
        ...(name !== undefined && { name: name.trim() }),
        ...(nameEn !== undefined && { nameEn: nameEn?.trim() || null }),
        ...(grades !== undefined && { grades: JSON.stringify(grades) }),
        ...(isCore !== undefined && { isCore }),
        ...(orderIndex !== undefined && { orderIndex }),
        ...(parentId !== undefined && { parentId: parentId || null }),
        ...(hasSubSubjects !== undefined && { hasSubSubjects }),
      },
      include: {
        parent: true,
        children: {
          orderBy: { orderIndex: 'asc' },
        },
      },
    });

    return NextResponse.json(subject);
  } catch (error) {
    console.error('Error updating subject:', error);
    return NextResponse.json({ error: 'فشل في تحديث المادة' }, { status: 500 });
  }
}

// DELETE: Delete a subject
export async function DELETE(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'يرجى تحديد المادة' }, { status: 400 });
    }

    // Check if subject has children
    const childrenCount = await db.schoolSubject.count({
      where: { parentId: id },
    });

    if (childrenCount > 0) {
      return NextResponse.json(
        { error: `لا يمكن حذف مادة لديها ${childrenCount} مواد فرعية. احذف المواد الفرعية أولاً` },
        { status: 400 }
      );
    }

    await db.schoolSubject.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting subject:', error);
    return NextResponse.json({ error: 'فشل في حذف المادة' }, { status: 500 });
  }
}
