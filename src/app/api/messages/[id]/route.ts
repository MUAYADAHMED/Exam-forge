import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
import { authenticateRequest, safeParseBody } from '@/lib/api-auth';
import type { NextRequest } from 'next/server';

// GET /api/messages/[id] - Get a single message
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  const { user } = auth;
  const { id } = await params;

  try {
    const message = await db.message.findUnique({ where: { id } });
    if (!message) {
      return NextResponse.json(
        { error: 'الرسالة غير موجودة' },
        { status: 404 }
      );
    }

    // Mark as read by this user
    let readByList: string[] = [];
    try {
      readByList = message.readBy ? JSON.parse(message.readBy) : [];
    } catch {}

    if (!readByList.includes(user.userId)) {
      readByList.push(user.userId);
      await db.message.update({
        where: { id },
        data: { readBy: JSON.stringify(readByList), isRead: true },
      });
    }

    return NextResponse.json({
      ...message,
      isReadByUser: true,
    });
  } catch (error) {
    console.error('GET /api/messages/[id] error:', error);
    return NextResponse.json(
      { error: 'حدث خطأ أثناء جلب الرسالة' },
      { status: 500 }
    );
  }
}

// PATCH /api/messages/[id] - Update message (mark as read, etc.)
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  const { user } = auth;
  const { id } = await params;

  const parsed = await safeParseBody(request);
  if (parsed instanceof NextResponse) return parsed;
  const body = parsed.body;

  try {
    const message = await db.message.findUnique({ where: { id } });
    if (!message) {
      return NextResponse.json(
        { error: 'الرسالة غير موجودة' },
        { status: 404 }
      );
    }

    // Validate action type
    const validActions = ['markRead', 'markUnread', 'updatePriority'];
    const action = body.action;
    if (action && !validActions.includes(action)) {
      return NextResponse.json(
        { error: 'إجراء غير صالح' },
        { status: 400 }
      );
    }

    let updateData: any = {};

    if (action === 'markRead' || (!action && body.isRead === true)) {
      let readByList: string[] = [];
      try {
        readByList = message.readBy ? JSON.parse(message.readBy) : [];
      } catch {}
      if (!readByList.includes(user.userId)) {
        readByList.push(user.userId);
      }
      updateData.readBy = JSON.stringify(readByList);
      updateData.isRead = true;
    } else if (action === 'markUnread' || (!action && body.isRead === false)) {
      let readByList: string[] = [];
      try {
        readByList = message.readBy ? JSON.parse(message.readBy) : [];
      } catch {}
      readByList = readByList.filter((uid: string) => uid !== user.userId);
      updateData.readBy = JSON.stringify(readByList);
      updateData.isRead = readByList.length > 0;
    }

    if (action === 'updatePriority' && body.priority) {
      const validPriorities = ['normal', 'important', 'urgent'];
      if (!validPriorities.includes(body.priority)) {
        return NextResponse.json(
          { error: 'أولوية غير صالحة' },
          { status: 400 }
        );
      }
      updateData.priority = body.priority;
    }

    const updated = await db.message.update({
      where: { id },
      data: updateData,
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error('PATCH /api/messages/[id] error:', error);
    return NextResponse.json(
      { error: 'حدث خطأ أثناء تحديث الرسالة' },
      { status: 500 }
    );
  }
}

// DELETE /api/messages/[id]
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  const { user } = auth;
  const { id } = await params;

  try {
    const message = await db.message.findUnique({ where: { id } });
    if (!message) {
      return NextResponse.json(
        { error: 'الرسالة غير موجودة' },
        { status: 404 }
      );
    }

    // Only sender or admin can delete
    if (message.senderId !== user.userId && user.role !== 'admin') {
      return NextResponse.json(
        { error: 'ليس لديك صلاحية حذف هذه الرسالة' },
        { status: 403 }
      );
    }

    await db.message.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('DELETE /api/messages/[id] error:', error);
    return NextResponse.json(
      { error: 'حدث خطأ أثناء حذف الرسالة' },
      { status: 500 }
    );
  }
}
