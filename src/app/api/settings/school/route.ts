import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { authenticateRequest } from '@/lib/api-auth';

// GET: Return all SchoolSettings as a single object
export async function GET(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  try {
    const settings = await db.schoolSettings.findMany();
    const settingsMap: Record<string, string> = {};
    for (const s of settings) {
      settingsMap[s.key] = s.value;
    }
    return NextResponse.json(settingsMap);
  } catch (error) {
    console.error('Error fetching school settings:', error);
    return NextResponse.json({ error: 'فشل في تحميل الإعدادات' }, { status: 500 });
  }
}

// PUT: Update multiple settings at once
export async function PUT(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  try {
    const body = await request.json();
    const { schoolName, academicYear, passPercentage, grades } = body;

    const updates: { key: string; value: string }[] = [];

    if (schoolName !== undefined) {
      updates.push({ key: 'schoolName', value: String(schoolName) });
    }
    if (academicYear !== undefined) {
      updates.push({ key: 'academicYear', value: String(academicYear) });
    }
    if (passPercentage !== undefined) {
      updates.push({ key: 'passPercentage', value: String(passPercentage) });
    }
    if (grades !== undefined) {
      updates.push({ key: 'grades', value: typeof grades === 'string' ? grades : JSON.stringify(grades) });
    }

    for (const update of updates) {
      await db.schoolSettings.upsert({
        where: { key: update.key },
        update: { value: update.value },
        create: { key: update.key, value: update.value },
      });
    }

    return NextResponse.json({ success: true, message: 'تم حفظ الإعدادات بنجاح' });
  } catch (error) {
    console.error('Error updating school settings:', error);
    return NextResponse.json({ error: 'فشل في حفظ الإعدادات' }, { status: 500 });
  }
}
