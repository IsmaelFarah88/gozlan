import { NextResponse } from 'next/server';
import { query, execute } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { RowDataPacket } from 'mysql2';

export async function GET() {
  try {
    const user = await getSession();
    if (!user || user.role !== 'admin') {
      return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
    }

    const rows = await query<Array<RowDataPacket>>('SELECT * FROM settings WHERE id = 1');
    return NextResponse.json({ settings: rows[0] || {} });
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

    const sets: string[] = [];
    const params: any[] = [];

    const stringFields = ['admin_phone', 'mikrotik_host', 'mikrotik_user', 'mikrotik_pass', 'whatsapp_gateway_url', 'whatsapp_gateway_token'];
    for (const field of stringFields) {
      if (data[field] !== undefined) {
        sets.push(`${field} = ?`);
        params.push(String(data[field]).trim());
      }
    }

    const intFields = ['plan_2m_price', 'plan_4m_price', 'plan_6m_price', 'plan_8m_price', 'plan_16m_price', 'plan_24m_price', 'plan_30m_price', 'plan_60m_price', 'plan_120m_price', 'mikrotik_port'];
    for (const field of intFields) {
      if (data[field] !== undefined) {
        sets.push(`${field} = ?`);
        params.push(Number(data[field]));
      }
    }

    const existing = await query<Array<RowDataPacket>>('SELECT id FROM settings WHERE id = 1');
    if (existing.length > 0) {
      await execute(`UPDATE settings SET ${sets.join(', ')} WHERE id = 1`, params);
    } else {
      params.push(1);
      await execute(`INSERT INTO settings (${['id', ...sets.map(s => s.split(' = ')[0])].join(', ')}) VALUES (${params.map(() => '?').join(', ')})`, params);
    }

    try {
      const { logAction } = require('@/lib/audit');
      await logAction(request, 'تعديل الإعدادات', `تعديل الحقول: ${sets.map(s => s.split(' = ')[0]).join(', ')}`);
    } catch {}

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Settings error:', error);
    return NextResponse.json({ error: 'خطأ في الخادم' }, { status: 500 });
  }
}
