import { db } from '@/lib/db';
import { NextResponse } from 'next/server';

export async function GET() {
  try {
    const sheets = await db.answerSheet.findMany({
      orderBy: { createdAt: 'desc' },
      include: { results: true },
    });
    return NextResponse.json(sheets);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
