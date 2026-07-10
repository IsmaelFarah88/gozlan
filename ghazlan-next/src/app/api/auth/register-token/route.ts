import { NextResponse } from 'next/server';
import { execute } from '@/lib/db';
import { getSession } from '@/lib/auth';

export async function POST(request: Request) {
  try {
    const user = await getSession();
    if (!user) {
      return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
    }

    const data = await request.json();
    const { token, device_type } = data;

    if (!token) {
      return NextResponse.json({ error: 'الرمز مطلوب' }, { status: 400 });
    }

    await execute(
      `INSERT INTO device_tokens (user_id, token, device_type) 
       VALUES (?, ?, ?) 
       ON DUPLICATE KEY UPDATE user_id = ?, device_type = ?`,
      [user.id, token, device_type || 'android', user.id, device_type || 'android']
    );

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Register token error:', error);
    return NextResponse.json({ error: 'خطأ في الخادم' }, { status: 500 });
  }
}
