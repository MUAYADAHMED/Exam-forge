import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
import { authenticateRequest } from '@/lib/api-auth';
import type { NextRequest } from 'next/server';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  try {
    const { id } = await params;

    const parent = await db.parent.findUnique({ where: { id } });
    if (!parent) {
      return NextResponse.json({ error: 'ولي الأمر غير موجود' }, { status: 404 });
    }

    // Parse studentIds from JSON
    let studentIds: string[] = [];
    try {
      studentIds = parent.studentIds ? JSON.parse(parent.studentIds) : [];
    } catch {
      studentIds = [];
    }

    if (studentIds.length === 0) {
      return NextResponse.json({
        parent,
        children: [],
        attendance: [],
        grades: [],
      });
    }

    // Batch fetch all children with their class sections
    const children = await db.student.findMany({
      where: { id: { in: studentIds } },
      include: {
        classSection: {
          select: {
            id: true,
            name: true,
            grade: true,
            sectionType: true,
          },
        },
      },
    });

    // Batch fetch attendance and grades for all children at once (N+1 fix)
    const [attendance, grades] = await Promise.all([
      db.attendance.findMany({
        where: { studentId: { in: studentIds } },
        orderBy: { createdAt: 'desc' },
        take: 100,
      }),
      db.studentGrade.findMany({
        where: { studentId: { in: studentIds } },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    // Group attendance and grades by studentId in JavaScript
    const attendanceByStudent: Record<string, typeof attendance> = {};
    for (const a of attendance) {
      const sid = a.studentId || '';
      if (!attendanceByStudent[sid]) attendanceByStudent[sid] = [];
      attendanceByStudent[sid].push(a);
    }

    const gradesByStudent: Record<string, typeof grades> = {};
    for (const g of grades) {
      const sid = g.studentId || '';
      if (!gradesByStudent[sid]) gradesByStudent[sid] = [];
      gradesByStudent[sid].push(g);
    }

    // Enrich children with their grouped data
    const enrichedChildren = children.map(child => ({
      ...child,
      attendance: attendanceByStudent[child.id] || [],
      grades: gradesByStudent[child.id] || [],
    }));

    return NextResponse.json({
      parent,
      children: enrichedChildren,
    });
  } catch (error) {
    console.error('GET /api/parents/[id]/children error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء جلب بيانات الأبناء' }, { status: 500 });
  }
}
