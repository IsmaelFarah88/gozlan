import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { RowDataPacket } from 'mysql2';

// GET /api/map/subscribers-unlinked - Get list of all subscribers for map linking dropdown
export async function GET() {
  try {
    const session = await getSession();
    if (!session || (session.role !== 'admin' && session.role !== 'employee')) {
      return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
    }

    const rows = await query<Array<RowDataPacket>>(
      'SELECT id, username, fullname, status, plan_name FROM subscribers ORDER BY fullname ASC'
    );
    return NextResponse.json({ subscribers: rows });
  } catch (error) {
    console.error('Get map subscribers error:', error);
    return NextResponse.json({ error: 'خطأ في الخادم' }, { status: 500 });
  }
}
