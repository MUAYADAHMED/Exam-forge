import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
import { authenticateRequest, safeParseBody } from '@/lib/api-auth';
import type { NextRequest } from 'next/server';

export async function POST(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  const parsed = await safeParseBody(request);
  if (parsed instanceof NextResponse) return parsed;
  const body = parsed.body;

  try {
    const students = body.students as Array<{ name: string; studentId?: string; grade?: string }>;
    
    if (!Array.isArray(students) || students.length === 0) {
      return NextResponse.json({ error: 'قائمة الطلاب مطلوبة' }, { status: 400 });
    }

    const validStudents = students.filter(s => s.name && s.name.trim());
    if (validStudents.length === 0) {
      return NextResponse.json({ error: 'لم يتم العثور على بيانات صالحة' }, { status: 400 });
    }

    // Check for duplicate studentIds first
    const studentIds = validStudents.filter(s => s.studentId).map(s => s.studentId!.trim());
    if (studentIds.length > 0) {
      const existing = await db.student.findMany({
        where: { studentId: { in: studentIds } },
        select: { studentId: true },
      });
      const existingIds = new Set(existing.map(e => e.studentId));
      const duplicates = validStudents.filter(s => s.studentId && existingIds.has(s.studentId!.trim()));
      if (duplicates.length > 0) {
        return NextResponse.json({ 
          error: `يوجد ${duplicates.length} طالب برقم موجود مسبقاً`,
          duplicates: duplicates.map(d => ({ name: d.name, studentId: d.studentId }))
        }, { status: 409 });
      }
    }

    const created = await db.student.createMany({
      data: validStudents.map(s => ({
        name: s.name.trim(),
        studentId: s.studentId ? s.studentId.trim() : null,
        grade: s.grade ? s.grade.trim() : null,
      })),
    });

    return NextResponse.json({ count: created.count });
  } catch (error) {
    console.error('POST /api/students/bulk error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء إضافة الطلاب' }, { status: 500 });
  }
}
