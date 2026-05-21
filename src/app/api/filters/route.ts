import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

const GRADES = ['الصف السابع', 'الصف الثامن', 'الأول الثانوي', 'الثاني الثانوي'];
const SEMESTERS = ['النصف الأول', 'النصف الثاني'];
const EXAM_TYPES = ['شهري', 'نصفي', 'نهائي'];

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type');
    const grade = searchParams.get('grade');

    switch (type) {
      case 'grades':
        return NextResponse.json(GRADES);

      case 'sections': {
        if (!grade) return NextResponse.json([]);
        const sections = await db.classSection.findMany({
          where: { grade, isActive: true },
          orderBy: { name: 'asc' },
          select: { id: true, name: true, sectionType: true, grade: true },
        });
        return NextResponse.json(sections);
      }

      case 'subjects': {
        if (!grade) {
          const allSubjects = await db.schoolSubject.findMany({
            orderBy: { orderIndex: 'asc' },
            select: { id: true, name: true, nameEn: true, grades: true, isCore: true },
          });
          return NextResponse.json(allSubjects);
        }
        const allSubjects = await db.schoolSubject.findMany({
          orderBy: { orderIndex: 'asc' },
          select: { id: true, name: true, nameEn: true, grades: true, isCore: true },
        });
        const filtered = allSubjects.filter((s) => {
          try {
            const grades: string[] = JSON.parse(s.grades);
            return grades.includes(grade);
          } catch {
            return false;
          }
        });
        return NextResponse.json(filtered);
      }

      case 'semesters':
        return NextResponse.json(SEMESTERS);

      case 'examTypes':
        return NextResponse.json(EXAM_TYPES);

      default:
        return NextResponse.json({ error: 'نوع الفلتر غير صالح' }, { status: 400 });
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
