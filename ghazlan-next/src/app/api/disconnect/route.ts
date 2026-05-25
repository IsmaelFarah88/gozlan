import { NextResponse } from 'next/server';
import { query, execute } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { RowDataPacket } from 'mysql2';

export async function POST() {
  try {
    const user = await getSession();
    if (!user || user.role !== 'admin') {
      return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
    }

    const expired = await query<Array<RowDataPacket>>(
      "SELECT id, username, fullname FROM subscribers WHERE expiry_date <= CURDATE() AND status = 'active'"
    );

    let disconnected = 0;
    for (const sub of expired) {
      await execute("UPDATE subscribers SET status = 'expired' WHERE id = ?", [sub.id]);
      disconnected++;
    }

    return NextResponse.json({
      success: true,
      message: `تم فصل ${disconnected} مشترك منتهي الاشتراك`,
      count: disconnected,
    });
  } catch (error) {
    console.error('Auto disconnect error:', error);
    return NextResponse.json({ error: 'خطأ في الخادم' }, { status: 500 });
  }
}
