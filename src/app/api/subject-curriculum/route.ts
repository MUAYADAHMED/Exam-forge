import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { authenticateRequest } from '@/lib/api-auth';
import { writeFile, mkdir, unlink } from 'fs/promises';
import { existsSync } from 'fs';
import path from 'path';

// GET: List all curriculum files, optionally filter by grade
export async function GET(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  try {
    const { searchParams } = new URL(request.url);
    const grade = searchParams.get('grade');

    const where: Record<string, unknown> = {};
    if (grade) where.grade = grade;

    const curricula = await db.subjectCurriculum.findMany({
      where: Object.keys(where).length > 0 ? where : undefined,
      include: {
        subject: {
          select: { id: true, name: true, nameEn: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json(curricula);
  } catch (error) {
    console.error('Error fetching curricula:', error);
    return NextResponse.json({ error: 'فشل في تحميل المناهج' }, { status: 500 });
  }
}

// POST: Upload a new curriculum PDF
export async function POST(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    const subjectId = formData.get('subjectId') as string;
    const grade = formData.get('grade') as string;
    const title = formData.get('title') as string;
    const description = formData.get('description') as string;

    // Validation
    if (!subjectId || !grade) {
      return NextResponse.json(
        { error: 'يرجى اختيار المادة والصف' },
        { status: 400 }
      );
    }

    if (!file) {
      return NextResponse.json(
        { error: 'يرجى اختيار ملف PDF' },
        { status: 400 }
      );
    }

    // Check file type
    if (file.type !== 'application/pdf') {
      return NextResponse.json(
        { error: 'يجب أن يكون الملف بصيغة PDF' },
        { status: 400 }
      );
    }

    // Check file size (max 50MB)
    if (file.size > 50 * 1024 * 1024) {
      return NextResponse.json(
        { error: 'حجم الملف يجب ألا يتجاوز 50 ميجابايت' },
        { status: 400 }
      );
    }

    // Check subject exists
    const subject = await db.schoolSubject.findUnique({
      where: { id: subjectId },
    });
    if (!subject) {
      return NextResponse.json(
        { error: 'المادة غير موجودة' },
        { status: 404 }
      );
    }

    // Check if curriculum already exists for this subject+grade
    const existing = await db.subjectCurriculum.findUnique({
      where: {
        subjectId_grade: { subjectId, grade },
      },
    });
    if (existing) {
      return NextResponse.json(
        { error: 'يوجد منهج مرفوع بالفعل لهذه المادة في هذا الصف، يرجى تعديله بدلاً من ذلك' },
        { status: 409 }
      );
    }

    // Save file
    const uploadDir = path.join(process.cwd(), 'upload', 'curriculum');
    await mkdir(uploadDir, { recursive: true });

    const fileExtension = path.extname(file.name) || '.pdf';
    const fileName = `${subjectId}_${grade.replace(/\s+/g, '_')}_${Date.now()}${fileExtension}`;
    const filePath = path.join(uploadDir, fileName);

    const bytes = await file.arrayBuffer();
    await writeFile(filePath, Buffer.from(bytes));

    // Create record
    const curriculum = await db.subjectCurriculum.create({
      data: {
        subjectId,
        grade,
        title: title?.trim() || `${subject.name} - ${grade}`,
        description: description?.trim() || null,
        pdfUrl: `upload/curriculum/${fileName}`,
        pdfFileName: file.name,
        fileSize: file.size,
        uploadedBy: auth.user.username,
      },
      include: {
        subject: { select: { id: true, name: true, nameEn: true } },
      },
    });

    return NextResponse.json(curriculum, { status: 201 });
  } catch (error) {
    console.error('Error uploading curriculum:', error);
    return NextResponse.json({ error: 'فشل في رفع المنهج' }, { status: 500 });
  }
}

// PUT: Update a curriculum (replace PDF or update metadata)
export async function PUT(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  try {
    const formData = await request.formData();
    const id = formData.get('id') as string;
    const file = formData.get('file') as File | null;
    const title = formData.get('title') as string;
    const description = formData.get('description') as string;

    if (!id) {
      return NextResponse.json({ error: 'يرجى تحديد المنهج' }, { status: 400 });
    }

    const existing = await db.subjectCurriculum.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: 'المنهج غير موجود' }, { status: 404 });
    }

    // If a new file is provided, replace the old one
    let pdfUrl = existing.pdfUrl;
    let pdfFileName = existing.pdfFileName;
    let fileSize = existing.fileSize;

    if (file) {
      if (file.type !== 'application/pdf') {
        return NextResponse.json(
          { error: 'يجب أن يكون الملف بصيغة PDF' },
          { status: 400 }
        );
      }

      if (file.size > 50 * 1024 * 1024) {
        return NextResponse.json(
          { error: 'حجم الملف يجب ألا يتجاوز 50 ميجابايت' },
          { status: 400 }
        );
      }

      const uploadDir = path.join(process.cwd(), 'upload', 'curriculum');
      await mkdir(uploadDir, { recursive: true });

      const fileExtension = path.extname(file.name) || '.pdf';
      const newFileName = `${existing.subjectId}_${existing.grade.replace(/\s+/g, '_')}_${Date.now()}${fileExtension}`;
      const filePath = path.join(uploadDir, newFileName);

      const bytes = await file.arrayBuffer();
      await writeFile(filePath, Buffer.from(bytes));

      pdfUrl = `upload/curriculum/${newFileName}`;
      pdfFileName = file.name;
      fileSize = file.size;
    }

    const curriculum = await db.subjectCurriculum.update({
      where: { id },
      data: {
        ...(title !== undefined && title !== null && { title: title.trim() || existing.title }),
        ...(description !== undefined && description !== null && { description: description.trim() || null }),
        pdfUrl,
        pdfFileName,
        fileSize,
      },
      include: {
        subject: { select: { id: true, name: true, nameEn: true } },
      },
    });

    return NextResponse.json(curriculum);
  } catch (error) {
    console.error('Error updating curriculum:', error);
    return NextResponse.json({ error: 'فشل في تحديث المنهج' }, { status: 500 });
  }
}

// DELETE: Delete a curriculum
export async function DELETE(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'يرجى تحديد المنهج' }, { status: 400 });
    }

    const existing = await db.subjectCurriculum.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: 'المنهج غير موجود' }, { status: 404 });
    }

    // Delete the actual PDF file from disk
    try {
      const filePath = path.join(process.cwd(), existing.pdfUrl);
      if (existsSync(filePath)) {
        await unlink(filePath);
      }
    } catch (fileError) {
      console.error('Failed to delete curriculum file:', fileError);
      // Continue with DB deletion even if file deletion fails
    }

    await db.subjectCurriculum.delete({ where: { id } });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting curriculum:', error);
    return NextResponse.json({ error: 'فشل في حذف المنهج' }, { status: 500 });
  }
}
