import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
import { authenticateRequest } from '@/lib/api-auth';
import type { NextRequest } from 'next/server';
import * as XLSX from 'xlsx';

export async function POST(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    const grade = formData.get('grade') as string | null;
    const classSectionId = formData.get('classSectionId') as string | null;

    if (!file) return NextResponse.json({ error: 'الملف مطلوب' }, { status: 400 });

    const buffer = Buffer.from(await file.arrayBuffer());
    const workbook = XLSX.read(buffer, { type: 'buffer' });
    const sheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[sheetName];
    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet);

    let added = 0;
    let skipped = 0;

    for (const row of rows) {
      const name = String(row['الاسم'] || row['name'] || row['اسم الطالب'] || '').trim();
      if (!name) { skipped++; continue; }

      const studentId = String(row['رقم الطالب'] || row['studentId'] || row['الرقم'] || '').trim();
      
      try {
        await db.student.create({
          data: {
            name,
            studentId: studentId || undefined,
            grade: grade || String(row['الصف'] || row['grade'] || '').trim() || undefined,
            classSectionId: classSectionId || undefined,
          },
        });
        added++;
      } catch {
        skipped++;
      }
    }

    return NextResponse.json({ success: true, added, skipped, total: rows.length });
  } catch (error) {
    console.error('Excel import error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء استيراد الملف' }, { status: 500 });
  }
}
