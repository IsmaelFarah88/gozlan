import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { getActiveHotspot, disconnectHotspotSession } from '@/lib/mikrotik';

export async function GET(request: Request) {
  try {
    const user = await getSession();
    if (!user || user.role !== 'admin') {
      return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
    }
    const { searchParams } = new URL(request.url);
    const serverId = Number(searchParams.get('server_id'));
    if (!serverId) return NextResponse.json({ error: 'معرف السيرفر مطلوب' }, { status: 400 });
    const sessions = await getActiveHotspot(serverId);
    return NextResponse.json({ sessions });
  } catch (error) {
    return NextResponse.json({ error: 'خطأ في الخادم' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const user = await getSession();
    if (!user || user.role !== 'admin') {
      return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
    }
    const { searchParams } = new URL(request.url);
    const serverId = Number(searchParams.get('server_id'));
    const id = searchParams.get('id');
    if (!serverId || !id) return NextResponse.json({ error: 'المعاملات مطلوبة' }, { status: 400 });
    const result = await disconnectHotspotSession(serverId, id);
    return NextResponse.json(result);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'خطأ في الخادم' }, { status: 500 });
  }
}
