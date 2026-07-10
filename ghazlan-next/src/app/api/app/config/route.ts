import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { RowDataPacket } from 'mysql2';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const rows = await query<Array<RowDataPacket>>(
      `SELECT 
        app_update_url, 
        app_force_update, 
        app_min_version, 
        app_maintenance_mode, 
        app_maintenance_message,
        broadcast_title, 
        broadcast_message, 
        broadcast_active, 
        broadcast_target 
       FROM settings WHERE id = 1`
    );
    const settings = rows[0] || {
      app_update_url: 'https://ghzlan.net/ghazlan-net.apk',
      app_force_update: 0,
      app_min_version: 1,
      app_maintenance_mode: 0,
      app_maintenance_message: '',
      broadcast_title: '',
      broadcast_message: '',
      broadcast_active: 0,
      broadcast_target: 'all'
    };

    return NextResponse.json({ config: settings });
  } catch (error) {
    console.error('App config fetch error:', error);
    return NextResponse.json({ error: 'خطأ في الخادم' }, { status: 500 });
  }
}
