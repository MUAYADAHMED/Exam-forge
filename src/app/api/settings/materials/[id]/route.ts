import { NextRequest, NextResponse } from 'next/server';
import { unlink } from 'fs/promises';
import { existsSync } from 'fs';
import path from 'path';
import { db } from '@/lib/db';

// DELETE: Delete material and its file
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const material = await db.supplementaryMaterial.findUnique({
      where: { id },
    });

    if (!material) {
      return NextResponse.json({ error: 'المادة غير موجودة' }, { status: 404 });
    }

    // Delete file from disk
    if (material.fileUrl) {
      const filePath = path.join(process.cwd(), 'public', material.fileUrl);
      if (existsSync(filePath)) {
        await unlink(filePath);
      }
    }

    await db.supplementaryMaterial.delete({ where: { id } });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting material:', error);
    return NextResponse.json({ error: 'فشل في حذف المادة' }, { status: 500 });
  }
}
