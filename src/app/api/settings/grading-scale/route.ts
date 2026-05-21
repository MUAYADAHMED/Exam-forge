import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET: Return all GradingScale entries ordered by orderIndex
export async function GET() {
  try {
    const scales = await db.gradingScale.findMany({
      orderBy: { orderIndex: 'asc' },
    });
    return NextResponse.json(scales);
  } catch (error) {
    console.error('Error fetching grading scales:', error);
    return NextResponse.json({ error: 'فشل في تحميل سلم التقدير' }, { status: 500 });
  }
}

// POST: Create new grading scale entry
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { minScore, maxScore, gradeLabel, gradeEn, color, passMark, orderIndex } = body;

    if (minScore === undefined || maxScore === undefined || !gradeLabel?.trim()) {
      return NextResponse.json({ error: 'جميع الحقول مطلوبة' }, { status: 400 });
    }

    // Check for overlapping ranges
    const existingScales = await db.gradingScale.findMany();
    for (const s of existingScales) {
      if (
        (minScore >= s.minScore && minScore < s.maxScore) ||
        (maxScore > s.minScore && maxScore <= s.maxScore) ||
        (minScore <= s.minScore && maxScore >= s.maxScore)
      ) {
        return NextResponse.json(
          { error: `تداخل في النطاق مع "${s.gradeLabel}" (${s.minScore}-${s.maxScore})` },
          { status: 400 }
        );
      }
    }

    const scale = await db.gradingScale.create({
      data: {
        minScore: parseFloat(minScore),
        maxScore: parseFloat(maxScore),
        gradeLabel: gradeLabel.trim(),
        gradeEn: gradeEn?.trim() || null,
        color: color?.trim() || null,
        passMark: passMark !== false,
        orderIndex: orderIndex !== undefined ? parseInt(orderIndex) : existingScales.length,
      },
    });

    return NextResponse.json(scale, { status: 201 });
  } catch (error) {
    console.error('Error creating grading scale:', error);
    return NextResponse.json({ error: 'فشل في إنشاء سلم التقدير' }, { status: 500 });
  }
}

// PUT: Update existing entry
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, minScore, maxScore, gradeLabel, gradeEn, color, passMark, orderIndex } = body;

    if (!id) {
      return NextResponse.json({ error: 'معرف السجل مطلوب' }, { status: 400 });
    }

    const existing = await db.gradingScale.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: 'سجل التقدير غير موجود' }, { status: 404 });
    }

    // Check for overlapping ranges (excluding self)
    const existingScales = await db.gradingScale.findMany({
      where: { id: { not: id } },
    });
    const newMin = minScore !== undefined ? parseFloat(minScore) : existing.minScore;
    const newMax = maxScore !== undefined ? parseFloat(maxScore) : existing.maxScore;
    for (const s of existingScales) {
      if (
        (newMin >= s.minScore && newMin < s.maxScore) ||
        (newMax > s.minScore && newMax <= s.maxScore) ||
        (newMin <= s.minScore && newMax >= s.maxScore)
      ) {
        return NextResponse.json(
          { error: `تداخل في النطاق مع "${s.gradeLabel}" (${s.minScore}-${s.maxScore})` },
          { status: 400 }
        );
      }
    }

    const scale = await db.gradingScale.update({
      where: { id },
      data: {
        ...(minScore !== undefined && { minScore: parseFloat(minScore) }),
        ...(maxScore !== undefined && { maxScore: parseFloat(maxScore) }),
        ...(gradeLabel && { gradeLabel: gradeLabel.trim() }),
        ...(gradeEn !== undefined && { gradeEn: gradeEn?.trim() || null }),
        ...(color !== undefined && { color: color?.trim() || null }),
        ...(passMark !== undefined && { passMark: passMark }),
        ...(orderIndex !== undefined && { orderIndex: parseInt(orderIndex) }),
      },
    });

    return NextResponse.json(scale);
  } catch (error) {
    console.error('Error updating grading scale:', error);
    return NextResponse.json({ error: 'فشل في تحديث سلم التقدير' }, { status: 500 });
  }
}

// DELETE: Remove entry
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'معرف السجل مطلوب' }, { status: 400 });
    }

    await db.gradingScale.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting grading scale:', error);
    return NextResponse.json({ error: 'فشل في حذف سلم التقدير' }, { status: 500 });
  }
}
