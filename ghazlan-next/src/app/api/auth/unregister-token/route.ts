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
    const { token } = data;

    if (token) {
      await execute('DELETE FROM device_tokens WHERE token = ?', [token]);
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Unregister token error:', error);
    return NextResponse.json({ error: 'خطأ في الخادم' }, { status: 500 });
  }
}
