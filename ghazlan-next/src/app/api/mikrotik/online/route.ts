import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { getOnlineUsers } from '@/lib/mikrotik';

export async function GET() {
  try {
    const user = await getSession();
    if (!user) {
      return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
    }

    const online = await getOnlineUsers();
    return NextResponse.json({ online_users: online, count: online.length });
  } catch (error) {
    return NextResponse.json({ error: 'خطأ في الخادم' }, { status: 500 });
  }
}
