import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { authenticateRequest } from '@/lib/api-auth';
import { readFile } from 'fs/promises';
import path from 'path';

// GET: Download/view a specific curriculum PDF
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  try {
    const { id } = await params;

    const curriculum = await db.subjectCurriculum.findUnique({
      where: { id },
      include: {
        subject: { select: { name: true } },
      },
    });

    if (!curriculum) {
      return NextResponse.json({ error: 'المنهج غير موجود' }, { status: 404 });
    }

    const filePath = path.join(process.cwd(), curriculum.pdfUrl);
    const fileBuffer = await readFile(filePath);

    return new NextResponse(fileBuffer, {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `inline; filename="${encodeURIComponent(curriculum.pdfFileName)}"`,
        'Content-Length': fileBuffer.length.toString(),
      },
    });
  } catch (error) {
    console.error('Error serving curriculum PDF:', error);
    return NextResponse.json({ error: 'فشل في فتح الملف' }, { status: 500 });
  }
}
