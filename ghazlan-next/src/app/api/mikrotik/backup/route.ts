import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { createBackup } from '@/lib/mikrotik';

export async function POST(request: Request) {
  try {
    const session = await getSession();
    if (!session || (session.role !== 'admin' && session.role !== 'employee')) {
      return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
    }

    const data = await request.json();
    const { server_id } = data;

    if (!server_id) {
      return NextResponse.json({ error: 'معرف السيرفر مطلوب' }, { status: 400 });
    }

    const res = await createBackup(Number(server_id));
    if (res.success) {
      const { logAction } = await import('@/lib/audit');
      await logAction(request, 'CREATE_BACKUP', `Created backup ${res.filename} for server ID ${server_id}`);
      return NextResponse.json({ success: true, filename: res.filename });
    } else {
      return NextResponse.json({ error: res.error || 'فشل عمل نسخة احتياطية' }, { status: 500 });
    }
  } catch (error) {
    return NextResponse.json({ error: 'خطأ في الخادم' }, { status: 500 });
  }
}
