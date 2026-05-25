import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { getSystemResources } from '@/lib/mikrotik';

export async function GET(request: Request) {
  try {
    const session = await getSession();
    if (!session || (session.role !== 'admin' && session.role !== 'employee')) {
      return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const serverId = searchParams.get('server_id');

    if (!serverId) {
      return NextResponse.json({ error: 'معرف السيرفر مطلوب' }, { status: 400 });
    }

    const res = await getSystemResources(Number(serverId));
    if (res.success) {
      return NextResponse.json({ cpu: res.cpu, memory: res.memory, uptime: res.uptime });
    } else {
      return NextResponse.json({ error: res.error || 'فشل الاتصال بالميكروتك' }, { status: 500 });
    }
  } catch (error) {
    return NextResponse.json({ error: 'خطأ في الخادم' }, { status: 500 });
  }
}
