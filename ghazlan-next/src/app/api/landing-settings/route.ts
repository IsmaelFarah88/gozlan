import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { RowDataPacket } from 'mysql2';

export async function GET() {
  try {
    const rows = await query<Array<RowDataPacket>>(
      'SELECT admin_phone, plan_2m_price, plan_4m_price, plan_6m_price, plan_8m_price, plan_16m_price, plan_24m_price, plan_30m_price, plan_60m_price, plan_120m_price, landing_settings FROM settings WHERE id = 1'
    );
    const settings = rows[0] || {};
    
    if (settings.landing_settings && typeof settings.landing_settings === 'string') {
      try {
        settings.landing_settings = JSON.parse(settings.landing_settings);
      } catch (e) {
        console.error('Error parsing landing_settings in public API:', e);
        settings.landing_settings = null;
      }
    }
    
    return NextResponse.json({ settings });
  } catch (error) {
    console.error('Public settings GET error:', error);
    return NextResponse.json({ error: 'خطأ في الخادم' }, { status: 500 });
  }
}
