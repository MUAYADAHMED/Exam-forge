import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET: Return subjects with topics, filter by grade param
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const grade = searchParams.get('grade');

    const subjects = await db.schoolSubject.findMany({
      orderBy: { orderIndex: 'asc' },
      include: {
        topics: {
          where: grade ? { grade } : undefined,
          orderBy: [
            { unit: 'asc' },
            { orderIndex: 'asc' },
          ],
        },
      },
    });

    // Filter subjects that have topics for the specified grade
    // If grade is specified, only show subjects that have that grade in their grades JSON
    let filteredSubjects = subjects;
    if (grade) {
      filteredSubjects = subjects.filter((subject) => {
        try {
          const grades = JSON.parse(subject.grades);
          return grades.includes(grade);
        } catch {
          return true;
        }
      });
    }

    return NextResponse.json(filteredSubjects);
  } catch (error) {
    console.error('Error fetching curriculum:', error);
    return NextResponse.json({ error: 'فشل في تحميل المنهج' }, { status: 500 });
  }
}
