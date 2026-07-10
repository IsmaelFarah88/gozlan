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
    const settings = rows[0] || {};
    if (settings.landing_settings && typeof settings.landing_settings === 'string') {
      try {
        settings.landing_settings = JSON.parse(settings.landing_settings);
      } catch (e) {
        console.error('Error parsing landing_settings:', e);
      }
    }
    return NextResponse.json({ settings });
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

    const stringFields = [
      'admin_phone', 'mikrotik_host', 'mikrotik_user', 'mikrotik_pass', 
      'whatsapp_gateway_url', 'whatsapp_gateway_token', 
      'app_update_url', 'app_maintenance_message'
    ];
    for (const field of stringFields) {
      if (data[field] !== undefined) {
        sets.push(`${field} = ?`);
        params.push(data[field] !== null ? String(data[field]).trim() : null);
      }
    }

    const intFields = [
      'plan_2m_price', 'plan_4m_price', 'plan_6m_price', 'plan_8m_price', 'plan_16m_price', 
      'plan_24m_price', 'plan_30m_price', 'plan_60m_price', 'plan_120m_price', 'mikrotik_port',
      'app_min_version', 'app_force_update', 'app_maintenance_mode'
    ];
    for (const field of intFields) {
      if (data[field] !== undefined) {
        sets.push(`${field} = ?`);
        params.push(Number(data[field]));
      }
    }

    if (data.landing_settings !== undefined) {
      sets.push('landing_settings = ?');
      const val = typeof data.landing_settings === 'object'
        ? JSON.stringify(data.landing_settings)
        : String(data.landing_settings);
      params.push(val);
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
