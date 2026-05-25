import { NextResponse } from 'next/server';
import { query, execute } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { RowDataPacket } from 'mysql2';

export async function GET() {
  try {
    const user = await getSession();
    if (!user) {
      return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
    }

    const rows = await query<Array<RowDataPacket>>(
      'SELECT broadcast_title, broadcast_message, broadcast_active, broadcast_target FROM settings WHERE id = 1'
    );
    const settings = rows[0] || {
      broadcast_title: '',
      broadcast_message: '',
      broadcast_active: false,
      broadcast_target: 'all',
    };

    return NextResponse.json({ broadcast: settings });
  } catch (error) {
    console.error('Fetch broadcast error:', error);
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

    const title = String(data.broadcast_title || '').trim();
    const message = String(data.broadcast_message || '').trim();
    const active = !!data.broadcast_active;
    const target = String(data.broadcast_target || 'all').trim();

    const existing = await query<Array<RowDataPacket>>('SELECT id FROM settings WHERE id = 1');
    if (existing.length > 0) {
      await execute(
        'UPDATE settings SET broadcast_title = ?, broadcast_message = ?, broadcast_active = ?, broadcast_target = ? WHERE id = 1',
        [title, message, active ? 1 : 0, target]
      );
    } else {
      await execute(
        'INSERT INTO settings (id, broadcast_title, broadcast_message, broadcast_active, broadcast_target) VALUES (1, ?, ?, ?, ?)',
        [title, message, active ? 1 : 0, target]
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Update broadcast error:', error);
    return NextResponse.json({ error: 'خطأ في الخادم' }, { status: 500 });
  }
}
