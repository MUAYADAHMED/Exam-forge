import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { authenticateRequest, safeParseBody } from '@/lib/api-auth';

// GET: Return all ClassSection entries, filter by grade param
export async function GET(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  try {
    const { searchParams } = new URL(request.url);
    const grade = searchParams.get('grade');

    const where = grade ? { grade } : {};

    const classes = await db.classSection.findMany({
      where,
      include: {
        _count: {
          select: { students: true },
        },
      },
      orderBy: { name: 'asc' },
    });

    return NextResponse.json(classes);
  } catch (error) {
    console.error('Error fetching classes:', error);
    return NextResponse.json({ error: 'فشل في تحميل الفصول' }, { status: 500 });
  }
}

// POST: Create new class section
export async function POST(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  const parsed = await safeParseBody(request);
  if (parsed instanceof NextResponse) return parsed;
  const body = parsed.body;

  try {
    const { name, grade, sectionType, capacity } = body;

    if (!name?.trim() || !grade?.trim()) {
      return NextResponse.json({ error: 'اسم القسم والصف مطلوبان' }, { status: 400 });
    }

    // Check for duplicate
    const existing = await db.classSection.findFirst({
      where: {
        name: name.trim(),
        grade: grade.trim(),
        ...(sectionType?.trim() ? { sectionType: sectionType.trim() } : {}),
      },
    });

    if (existing) {
      return NextResponse.json({ error: 'هذا القسم موجود مسبقاً' }, { status: 400 });
    }

    const cls = await db.classSection.create({
      data: {
        name: name.trim(),
        grade: grade.trim(),
        sectionType: sectionType?.trim() || null,
        capacity: capacity ? parseInt(capacity) : null,
      },
    });

    return NextResponse.json(cls, { status: 201 });
  } catch (error) {
    console.error('Error creating class section:', error);
    return NextResponse.json({ error: 'فشل في إنشاء القسم' }, { status: 500 });
  }
}
