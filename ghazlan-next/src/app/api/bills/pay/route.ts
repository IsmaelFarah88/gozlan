import { NextResponse } from 'next/server';
import { getPool } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { RowDataPacket } from 'mysql2';

// POST /api/bills/pay - Process payment (wallet or cash)
export async function POST(request: Request) {
  try {
    const user = await getSession();
    if (!user || !['admin', 'employee', 'agent'].includes(user.role)) {
      return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
    }

    const data = await request.json();
    const { subscriber_id, amount, payment_method, notes } = data;
    const payFrom = payment_method || 'wallet';

    if (!subscriber_id || amount === undefined || amount === null || amount < 0 || (amount <= 0 && payment_method !== 'debt')) {
      return NextResponse.json({ error: 'بيانات الدفع ناقصة أو غير صالحة' }, { status: 400 });
    }

    const { processPayment } = require('@/lib/billing');
    const result = await processPayment({
      subscriber_id,
      amount: Number(amount),
      paidBy: user.id,
      paidByName: user.full_name,
      payFrom,
      notes,
    });

    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    return NextResponse.json({
      success: true,
      message: '✅ تم الدفع بنجاح' + (result.mikrotik_activated ? ' وتم تفعيل الحساب بالسيرفر' : ''),
      bill_id: result.bill_id,
      subscriber: '',
      amount: Number(amount),
      remaining_debt: result.remaining_debt,
      mikrotik_activated: result.mikrotik_activated,
    });
  } catch (error) {
    console.error('Payment error:', error);
    return NextResponse.json({ error: 'خطأ في الخادم' }, { status: 500 });
  }
}
