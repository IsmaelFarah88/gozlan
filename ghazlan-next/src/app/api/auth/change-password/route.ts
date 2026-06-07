import { NextResponse } from 'next/server';
import { query, execute } from '@/lib/db';
import { getSession, hashPassword, verifyPassword } from '@/lib/auth';
import { RowDataPacket } from 'mysql2';

export async function POST(request: Request) {
  try {
    const user = await getSession();
    if (!user) {
      return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
    }

    const data = await request.json();
    const { currentPassword, newPassword } = data;

    if (!currentPassword || !newPassword) {
      return NextResponse.json({ error: 'يرجى إدخال كلمة المرور الحالية والجديدة' }, { status: 400 });
    }

    if (newPassword.length < 6) {
      return NextResponse.json({ error: 'كلمة المرور الجديدة يجب أن تكون 6 أحرف على الأقل' }, { status: 400 });
    }

    // Get current password hash
    const rows = await query<Array<RowDataPacket>>(
      'SELECT password FROM users WHERE id = ?',
      [user.id]
    );

    if (rows.length === 0) {
      return NextResponse.json({ error: 'المستخدم غير موجود' }, { status: 404 });
    }

    const currentHash = rows[0].password;
    const isCorrect = await verifyPassword(currentPassword, currentHash);
    if (!isCorrect) {
      return NextResponse.json({ error: 'كلمة المرور الحالية غير صحيحة' }, { status: 400 });
    }

    // Hash and save new password
    const hashed = await hashPassword(newPassword);
    await execute(
      'UPDATE users SET password = ? WHERE id = ?',
      [hashed, user.id]
    );

    // Log the change
    const { logAction } = await import('@/lib/audit');
    await logAction(request, 'CHANGE_PASSWORD', `قام المستخدم ${user.username} بتغيير كلمة المرور الخاصة به`);

    return NextResponse.json({ success: true, message: 'تم تغيير كلمة المرور بنجاح' });
  } catch (error) {
    console.error('Change password error:', error);
    return NextResponse.json({ error: 'خطأ في الخادم' }, { status: 500 });
  }
}
