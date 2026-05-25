import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { query } from '@/lib/db';
import { RowDataPacket } from 'mysql2';

export async function POST(request: Request) {
  try {
    const user = await getSession();
    if (!user || !['admin', 'employee', 'agent'].includes(user.role)) {
      return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
    }

    const data = await request.json();
    const { bill_id, payment_method } = data;
    const payFrom = payment_method || 'wallet';

    if (!bill_id) {
      return NextResponse.json({ error: 'معرف الفاتورة مطلوب' }, { status: 400 });
    }

    const bills = await query<Array<RowDataPacket>>(
      'SELECT * FROM bills WHERE id = ? AND status = ?',
      [bill_id, 'pending']
    );
    if (bills.length === 0) {
      return NextResponse.json({ error: 'الفاتورة غير موجودة أو مدفوعة مسبقاً' }, { status: 404 });
    }

    const bill = bills[0];

    const { processPayment } = require('@/lib/billing');
    const result = await processPayment({
      subscriber_id: bill.subscriber_id,
      amount: Number(bill.amount),
      paidBy: user.id,
      paidByName: user.full_name,
      payFrom,
      notes: `دفع فاتورة #${bill_id}`,
    });

    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    return NextResponse.json({
      success: true,
      message: '✅ تم الدفع بنجاح',
      subscriber: '',
      amount: Number(bill.amount),
    });
  } catch (error) {
    console.error('Payment error:', error);
    return NextResponse.json({ error: 'خطأ في الخادم' }, { status: 500 });
  }
}
