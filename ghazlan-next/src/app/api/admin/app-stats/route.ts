import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { RowDataPacket } from 'mysql2';

export async function GET() {
  try {
    const user = await getSession();
    if (!user || !['admin', 'employee'].includes(user.role)) {
      return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
    }

    const totalRes = await query<Array<RowDataPacket>>('SELECT COUNT(*) as count FROM device_tokens');
    const uniqueRes = await query<Array<RowDataPacket>>('SELECT COUNT(DISTINCT user_id) as count FROM device_tokens');
    
    const roleRes = await query<Array<RowDataPacket>>(
      `SELECT u.role, COUNT(d.id) as count 
       FROM device_tokens d 
       JOIN users u ON d.user_id = u.id 
       GROUP BY u.role`
    );

    const roles = {
      subscriber: 0,
      agent: 0,
      employee: 0,
      admin: 0
    };

    for (const r of roleRes) {
      if (r.role in roles) {
        roles[r.role as keyof typeof roles] = r.count;
      }
    }

    return NextResponse.json({
      total_devices: totalRes[0]?.count || 0,
      unique_users: uniqueRes[0]?.count || 0,
      by_role: roles
    });
  } catch (error) {
    console.error('App stats error:', error);
    return NextResponse.json({ error: 'خطأ في الخادم' }, { status: 500 });
  }
}
