import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
import { getUserFromRequest, verifyPassword, hashPassword } from '@/lib/auth';

export async function POST(request: Request) {
  try {
    const user = await getUserFromRequest(request as any);
    if (!user) return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });

    const body = await request.json();
    const { currentPassword, newPassword } = body;

    if (!currentPassword || !newPassword) {
      return NextResponse.json({ error: 'جميع الحقول مطلوبة' }, { status: 400 });
    }
    if (newPassword.length < 6) {
      return NextResponse.json({ error: 'كلمة المرور الجديدة يجب أن تكون 6 أحرف على الأقل' }, { status: 400 });
    }

    const dbUser = await db.user.findUnique({ where: { id: user.userId } });
    if (!dbUser) return NextResponse.json({ error: 'المستخدم غير موجود' }, { status: 404 });

    const valid = await verifyPassword(currentPassword, dbUser.password);
    if (!valid) return NextResponse.json({ error: 'كلمة المرور الحالية غير صحيحة' }, { status: 401 });

    await db.user.update({
      where: { id: user.userId },
      data: { password: await hashPassword(newPassword) },
    });

    return NextResponse.json({ success: true, message: 'تم تغيير كلمة المرور بنجاح' });
  } catch (error) {
    return NextResponse.json({ error: 'حدث خطأ' }, { status: 500 });
  }
}
