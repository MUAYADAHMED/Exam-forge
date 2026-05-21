import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
import { authenticateRequest, safeParseBody } from '@/lib/api-auth';
import type { NextRequest } from 'next/server';

// GET /api/messages?filter=inbox|sent&userId=xxx&page=1&limit=20
export async function GET(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  const { user } = auth;

  try {
    const { searchParams } = new URL(request.url);
    const filter = searchParams.get('filter') || 'inbox';
    const page = parseInt(searchParams.get('page') || '1', 10);
    const limit = parseInt(searchParams.get('limit') || '20', 10);
    const skip = (page - 1) * limit;

    let messages: any[] = [];
    let total = 0;

    if (filter === 'sent') {
      // Messages sent by the current user
      const where = { senderId: user.userId };
      [messages, total] = await Promise.all([
        db.message.findMany({
          where,
          orderBy: { createdAt: 'desc' },
          skip,
          take: limit,
        }),
        db.message.count({ where }),
      ]);
    } else {
      // Inbox: messages where the current user is a recipient
      // recipientType "all" → everyone sees it
      // recipientType "grade" → recipientId matches user's grade context
      // recipientType "section" → recipientId matches user's section context
      // recipientType "individual" → recipientId matches user's userId

      // Build OR conditions for inbox
      const orConditions: any[] = [
        { recipientType: 'all' },
        { recipientType: 'individual', recipientId: user.userId },
      ];

      // If user is a teacher, look up their grades/sections
      if (user.role === 'teacher') {
        const teacher = await db.teacher.findFirst({
          where: { name: user.displayName },
        });
        if (teacher) {
          // Match by grade (stored as JSON array in teacher.grades)
          if (teacher.grades) {
            try {
              const grades: string[] = JSON.parse(teacher.grades);
              for (const g of grades) {
                orConditions.push({ recipientType: 'grade', recipientId: g });
              }
            } catch {}
          }
          // Match by section (stored as JSON array in teacher.sectionIds)
          if (teacher.sectionIds) {
            try {
              const sectionIds: string[] = JSON.parse(teacher.sectionIds);
              for (const sId of sectionIds) {
                orConditions.push({ recipientType: 'section', recipientId: sId });
              }
            } catch {}
          }
        }
      }

      // Also for admin, include grade and section targeted messages
      if (user.role === 'admin') {
        // Admin can see all messages including grade/section targeted
        orConditions.push({ recipientType: 'grade' });
        orConditions.push({ recipientType: 'section' });
      }

      const where = {
        senderId: { not: user.userId }, // Don't show own sent messages in inbox
        OR: orConditions,
      };

      [messages, total] = await Promise.all([
        db.message.findMany({
          where,
          orderBy: { createdAt: 'desc' },
          skip,
          take: limit,
        }),
        db.message.count({ where }),
      ]);
    }

    // Process read status for inbox messages
    const processedMessages = messages.map((msg: any) => {
      let readByList: string[] = [];
      try {
        readByList = msg.readBy ? JSON.parse(msg.readBy) : [];
      } catch {}
      const isReadByUser = readByList.includes(user.userId);
      return {
        ...msg,
        isReadByUser,
      };
    });

    return NextResponse.json({
      messages: processedMessages,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error('GET /api/messages error:', error);
    return NextResponse.json(
      { error: 'حدث خطأ أثناء جلب الرسائل' },
      { status: 500 }
    );
  }
}

// POST /api/messages - Create a new message
export async function POST(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  const { user } = auth;

  const parsed = await safeParseBody(request);
  if (parsed instanceof NextResponse) return parsed;
  const body = parsed.body;

  try {
    if (!body.subject || !body.content) {
      return NextResponse.json(
        { error: 'الموضوع والمحتوى مطلوبان' },
        { status: 400 }
      );
    }

    const validRecipientTypes = ['all', 'grade', 'section', 'individual'];
    const recipientType = validRecipientTypes.includes(body.recipientType)
      ? body.recipientType
      : 'all';

    if (recipientType !== 'all' && !body.recipientId) {
      return NextResponse.json(
        { error: 'يجب تحديد المستقبل عند عدم اختيار الجميع' },
        { status: 400 }
      );
    }

    const validPriorities = ['normal', 'important', 'urgent'];
    const priority = validPriorities.includes(body.priority)
      ? body.priority
      : 'normal';

    const message = await db.message.create({
      data: {
        senderId: user.userId,
        senderName: user.displayName,
        senderRole: user.role,
        recipientType,
        recipientId: body.recipientId || null,
        recipientName: body.recipientName || null,
        subject: body.subject.trim(),
        content: body.content.trim(),
        priority,
      },
    });

    return NextResponse.json(message, { status: 201 });
  } catch (error) {
    console.error('POST /api/messages error:', error);
    return NextResponse.json(
      { error: 'حدث خطأ أثناء إرسال الرسالة' },
      { status: 500 }
    );
  }
}
