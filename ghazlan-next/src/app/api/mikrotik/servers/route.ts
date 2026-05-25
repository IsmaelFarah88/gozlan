import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { execute, query } from '@/lib/db';

export async function GET() {
  try {
    const user = await getSession();
    if (!user || user.role !== 'admin') {
      return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
    }
    const servers = await query('SELECT * FROM mikrotik_servers ORDER BY name');
    return NextResponse.json({ servers });
  } catch (error) {
    return NextResponse.json({ error: 'خطأ في الخادم' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const user = await getSession();
    if (!user || user.role !== 'admin') {
      return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
    }

    const data = await request.json();
    const { name, host, port, username, password, type, location, notes, is_active } = data;

    if (!name || !host || !username) {
      return NextResponse.json({ error: 'الاسم والمضيف واسم المستخدم مطلوبون' }, { status: 400 });
    }

    const result = await execute(
      `INSERT INTO mikrotik_servers (name, host, port, username, password, type, location, notes, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [name, host, port || 8728, username, password || '', type || 'both', location || '', notes || '', is_active !== false ? 1 : 0]
    );

    return NextResponse.json({ success: true, id: (result as any).insertId });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'خطأ في الخادم' }, { status: 500 });
  }
}
