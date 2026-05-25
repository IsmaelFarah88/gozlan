import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { RowDataPacket } from 'mysql2';

// GET /api/bills/subscriber?id=X - Get bills for a specific subscriber
export async function GET(request: Request) {
  try {
    const user = await getSession();
    if (!user) {
      return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const subscriberId = searchParams.get('id');

    if (!subscriberId) {
      return NextResponse.json({ error: 'معرف المشترك مطلوب' }, { status: 400 });
    }

    const bills = await query<Array<RowDataPacket>>(
      `SELECT b.*, u.full_name as payer_name
       FROM bills b
       LEFT JOIN users u ON b.paid_by = u.id
       WHERE b.subscriber_id = ?
       ORDER BY b.created_at DESC`,
      [subscriberId]
    );

    return NextResponse.json({ bills });
  } catch (error) {
    return NextResponse.json({ error: 'خطأ في الخادم' }, { status: 500 });
  }
}
