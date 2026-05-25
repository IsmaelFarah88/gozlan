import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { execute, query } from '@/lib/db';

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getSession();
    if (!user || user.role !== 'admin') {
      return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
    }
    const { id } = await params;
    const rows = await query('SELECT * FROM mikrotik_servers WHERE id = ?', [id]);
    if (!rows.length) {
      return NextResponse.json({ error: 'السيرفر غير موجود' }, { status: 404 });
    }
    return NextResponse.json({ server: rows[0] });
  } catch (error) {
    return NextResponse.json({ error: 'خطأ في الخادم' }, { status: 500 });
  }
}

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getSession();
    if (!user || user.role !== 'admin') {
      return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
    }

    const { id } = await params;
    const data = await request.json();
    const { name, host, port, username, password, type, location, notes, is_active } = data;

    if (!name || !host || !username) {
      return NextResponse.json({ error: 'الاسم والمضيف واسم المستخدم مطلوبون' }, { status: 400 });
    }

    await execute(
      `UPDATE mikrotik_servers SET name=?, host=?, port=?, username=?, password=?, type=?, location=?, notes=?, is_active=?
       WHERE id=?`,
      [name, host, port || 8728, username, password || '', type || 'both', location || '', notes || '', is_active !== false ? 1 : 0, id]
    );

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'خطأ في الخادم' }, { status: 500 });
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getSession();
    if (!user || user.role !== 'admin') {
      return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
    }
    const { id } = await params;
    await execute('DELETE FROM mikrotik_servers WHERE id = ?', [id]);
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: 'خطأ في الخادم' }, { status: 500 });
  }
}
