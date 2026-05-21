import { NextRequest, NextResponse } from 'next/server';
import { writeFile, mkdir } from 'fs/promises';
import { existsSync } from 'fs';
import path from 'path';
import { db } from '@/lib/db';

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('logo') as File | null;

    if (!file) {
      return NextResponse.json({ error: 'لم يتم اختيار ملف' }, { status: 400 });
    }

    // Validate file type
    const allowedTypes = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json({ error: 'نوع الملف غير مدعوم. يُرجى رفع صورة PNG أو JPG' }, { status: 400 });
    }

    // Validate file size (max 2MB)
    if (file.size > 2 * 1024 * 1024) {
      return NextResponse.json({ error: 'حجم الملف يتجاوز 2 ميجابايت' }, { status: 400 });
    }

    const uploadsDir = path.join(process.cwd(), 'public', 'uploads');
    if (!existsSync(uploadsDir)) {
      await mkdir(uploadsDir, { recursive: true });
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // Always save as logo.png
    const filePath = path.join(uploadsDir, 'logo.png');
    await writeFile(filePath, buffer);

    // Update SchoolSettings
    await db.schoolSettings.upsert({
      where: { key: 'logoUrl' },
      update: { value: '/uploads/logo.png' },
      create: { key: 'logoUrl', value: '/uploads/logo.png' },
    });

    return NextResponse.json({ success: true, logoUrl: '/uploads/logo.png' });
  } catch (error) {
    console.error('Error uploading logo:', error);
    return NextResponse.json({ error: 'فشل في رفع الشعار' }, { status: 500 });
  }
}
