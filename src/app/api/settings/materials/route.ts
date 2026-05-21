import { NextRequest, NextResponse } from 'next/server';
import { writeFile, mkdir, unlink } from 'fs/promises';
import { existsSync } from 'fs';
import path from 'path';
import { db } from '@/lib/db';

// GET: Return all supplementary materials, filter by grade/subject
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const grade = searchParams.get('grade');
    const subjectId = searchParams.get('subjectId');

    const where: Record<string, unknown> = {};
    if (grade) where.grade = grade;
    if (subjectId) where.subjectId = subjectId;

    const materials = await db.supplementaryMaterial.findMany({
      where,
      include: {
        subject: {
          select: { name: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json(materials);
  } catch (error) {
    console.error('Error fetching materials:', error);
    return NextResponse.json({ error: 'فشل في تحميل المواد' }, { status: 500 });
  }
}

// POST: Upload new material
export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const title = formData.get('title') as string;
    const description = formData.get('description') as string;
    const subjectId = formData.get('subjectId') as string;
    const grade = formData.get('grade') as string;
    const file = formData.get('file') as File | null;
    const textContent = formData.get('textContent') as string;

    if (!title?.trim()) {
      return NextResponse.json({ error: 'عنوان المادة مطلوب' }, { status: 400 });
    }

    let fileUrl: string | null = null;
    let fileName: string | null = null;
    let fileType: string | null = null;
    let content: string | null = textContent?.trim() || null;

    if (file && file.size > 0) {
      // Validate file type
      const allowedTypes = [
        'application/pdf',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'text/plain',
        'text/plain',
      ];
      const allowedExtensions = ['.pdf', '.docx', '.txt'];

      const ext = path.extname(file.name).toLowerCase();
      if (!allowedExtensions.includes(ext)) {
        return NextResponse.json(
          { error: 'نوع الملف غير مدعوم. يُرجى رفع PDF أو DOCX أو TXT' },
          { status: 400 }
        );
      }

      // Save file
      const uploadsDir = path.join(process.cwd(), 'public', 'uploads', 'materials');
      if (!existsSync(uploadsDir)) {
        await mkdir(uploadsDir, { recursive: true });
      }

      const uniqueName = `${Date.now()}-${file.name}`;
      const filePath = path.join(uploadsDir, uniqueName);
      const bytes = await file.arrayBuffer();
      const buffer = Buffer.from(bytes);
      await writeFile(filePath, buffer);

      fileUrl = `/uploads/materials/${uniqueName}`;
      fileName = file.name;
      fileType = ext.replace('.', '');

      // Extract text content from the file for AI use
      if (!content) {
        content = await extractTextFromFile(buffer, ext);
      }
    }

    const material = await db.supplementaryMaterial.create({
      data: {
        title: title.trim(),
        description: description?.trim() || null,
        subjectId: subjectId || null,
        grade: grade || null,
        fileUrl,
        fileName,
        fileType,
        content,
        uploadedBy: 'SYSTEM_USER',
      },
    });

    return NextResponse.json(material, { status: 201 });
  } catch (error) {
    console.error('Error uploading material:', error);
    return NextResponse.json({ error: 'فشل في رفع المادة' }, { status: 500 });
  }
}

async function extractTextFromFile(buffer: Buffer, ext: string): Promise<string> {
  try {
    if (ext === '.txt') {
      return buffer.toString('utf-8');
    }
    if (ext === '.docx') {
      // Use adm-zip to extract text from DOCX
      const AdmZip = (await import('adm-zip')).default;
      const zip = new AdmZip(buffer);
      const entry = zip.getEntry('word/document.xml');
      if (entry) {
        const xmlContent = entry.getData().toString('utf-8');
        // Extract text between <w:t> tags
        const textMatches = xmlContent.match(/<w:t[^>]*>([^<]*)<\/w:t>/g);
        if (textMatches) {
          return textMatches
            .map((m) => m.replace(/<w:t[^>]*>/, '').replace(/<\/w:t>/, ''))
            .join(' ')
            .trim();
        }
      }
      return '';
    }
    if (ext === '.pdf') {
      // Use pdf-parse to extract text from PDF
      try {
        const pdfParse = (await import('pdf-parse')).default;
        const data = await pdfParse(buffer);
        return data.text || '';
      } catch {
        return '';
      }
    }
    return '';
  } catch {
    return '';
  }
}
