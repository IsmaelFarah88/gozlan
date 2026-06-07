import { NextResponse } from 'next/server';
import { query, execute } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { RowDataPacket } from 'mysql2';

export async function GET(request: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
    }

    if (session.role === 'subscriber') {
      const subs = await query<Array<RowDataPacket>>('SELECT id FROM subscribers WHERE user_id = ?', [session.id]);
      if (subs.length === 0) {
        return NextResponse.json({ error: 'لم يتم العثور على بيانات المشترك' }, { status: 404 });
      }
      const subId = subs[0].id;

      const rows = await query<Array<RowDataPacket>>(
        'SELECT * FROM offline_payments WHERE subscriber_id = ? ORDER BY created_at DESC',
        [subId]
      );
      return NextResponse.json({ payments: rows });
    } else if (session.role === 'admin' || session.role === 'employee') {
      const rows = await query<Array<RowDataPacket>>(
        `SELECT op.*, s.fullname as subscriber_name, s.username as subscriber_username 
         FROM offline_payments op 
         JOIN subscribers s ON op.subscriber_id = s.id 
         ORDER BY op.created_at DESC`
      );
      return NextResponse.json({ payments: rows });
    } else {
      return NextResponse.json({ error: 'غير مصرح' }, { status: 403 });
    }
  } catch (error) {
    console.error('Offline payments GET error:', error);
    return NextResponse.json({ error: 'خطأ في الخادم' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await getSession();
    if (!session || session.role !== 'subscriber') {
      return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
    }

    const subs = await query<Array<RowDataPacket>>('SELECT id FROM subscribers WHERE user_id = ?', [session.id]);
    if (subs.length === 0) {
      return NextResponse.json({ error: 'لم يتم العثور على بيانات المشترك' }, { status: 404 });
    }
    const subId = subs[0].id;

    const data = await request.json();
    const { amount, receipt_image, notes } = data;

    const paymentAmount = Number(amount);
    if (isNaN(paymentAmount) || paymentAmount <= 0) {
      return NextResponse.json({ error: 'مبلغ غير صالح' }, { status: 400 });
    }

    await execute(
      "INSERT INTO offline_payments (subscriber_id, amount, receipt_image, status, notes) VALUES (?, ?, ?, 'pending', ?)",
      [subId, paymentAmount, receipt_image || null, notes || '']
    );

    const { logAction } = await import('@/lib/audit');
    await logAction(request, 'SUBMIT_OFFLINE_PAYMENT', `Subscriber ${session.username} submitted offline payment request of ${paymentAmount} L.S`);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Offline payments POST error:', error);
    return NextResponse.json({ error: 'خطأ في الخادم' }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const session = await getSession();
    if (!session || (session.role !== 'admin' && session.role !== 'employee')) {
      return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
    }

    const data = await request.json();
    const { id, status } = data; 

    if (!id || !status || (status !== 'approved' && status !== 'rejected')) {
      return NextResponse.json({ error: 'بيانات غير صالحة' }, { status: 400 });
    }

    const payments = await query<Array<RowDataPacket>>(
      'SELECT * FROM offline_payments WHERE id = ?',
      [id]
    );
    if (payments.length === 0) {
      return NextResponse.json({ error: 'الطلب غير موجود' }, { status: 404 });
    }

    const payment = payments[0];
    if (payment.status !== 'pending') {
      return NextResponse.json({ error: 'هذا الطلب تمت معالجته مسبقاً' }, { status: 400 });
    }

    if (status === 'rejected') {
      await execute('UPDATE offline_payments SET status = ? WHERE id = ?', ['rejected', id]);
      const { logAction } = await import('@/lib/audit');
      await logAction(request, 'REJECT_OFFLINE_PAYMENT', `Rejected offline payment request ID ${id}`);
      return NextResponse.json({ success: true });
    }

    const { getPool } = await import('@/lib/db');
    const conn = await getPool().getConnection();
    
    try {
      await conn.beginTransaction();

      const [subs] = await conn.execute<RowDataPacket[]>('SELECT user_id, fullname FROM subscribers WHERE id = ?', [payment.subscriber_id]);
      if (subs.length === 0) {
        await conn.rollback();
        conn.release();
        return NextResponse.json({ error: 'المشترك المرتبط بالطلب غير موجود' }, { status: 404 });
      }
      const sub = subs[0];

      const [userRows] = await conn.execute<RowDataPacket[]>('SELECT wallet_balance FROM users WHERE id = ? FOR UPDATE', [sub.user_id]);
      if (userRows.length === 0) {
        await conn.rollback();
        conn.release();
        return NextResponse.json({ error: 'حساب المستخدم غير موجود' }, { status: 404 });
      }

      const [adminRows] = await conn.execute<RowDataPacket[]>('SELECT id, wallet_balance FROM users WHERE role = ? LIMIT 1 FOR UPDATE', ['admin']);
      if (adminRows.length === 0) {
        await conn.rollback();
        conn.release();
        return NextResponse.json({ error: 'حساب المدير غير موجود في النظام' }, { status: 404 });
      }
      const adminUser = adminRows[0];
      const adminBal = parseFloat(adminUser.wallet_balance || 0);
      const amount = Number(payment.amount);
      
      if (adminBal < amount) {
        await conn.rollback();
        conn.release();
        return NextResponse.json({ error: 'رصيد محفظة المدير غير كافٍ للموافقة على هذا المبلغ' }, { status: 400 });
      }

      const balanceBefore = Number(userRows[0].wallet_balance);
      const balanceAfter = balanceBefore + amount;
      const adminNewBalance = adminBal - amount;

      await conn.execute('UPDATE offline_payments SET status = ? WHERE id = ?', ['approved', id]);
      await conn.execute('UPDATE users SET wallet_balance = ? WHERE id = ?', [balanceAfter, sub.user_id]);

      await conn.execute(
        `INSERT INTO wallet_transactions (user_id, type, amount, balance_before, balance_after, description, reference_type, reference_id, created_by)
         VALUES (?, 'credit', ?, ?, ?, ?, 'offline_payment', ?, ?)`,
        [sub.user_id, amount, balanceBefore, balanceAfter, `شحن رصيد يدوياً من إيصال دفع ورقي رقم #${id}`, id, session.id]
      );

      await conn.execute('UPDATE users SET wallet_balance = ? WHERE id = ?', [adminNewBalance, adminUser.id]);
      await conn.execute(
        `INSERT INTO wallet_transactions (user_id, type, amount, balance_before, balance_after, description, reference_type, reference_id, created_by)
         VALUES (?, 'debit', ?, ?, ?, ?, 'offline_payment_approval', ?, ?)`,
        [adminUser.id, amount, adminBal, adminNewBalance, `خصم شحن إيصال رقم #${id} للمشترك ${sub.fullname}`, id, session.id]
      );

      await conn.commit();
      conn.release();

      const { logAction } = await import('@/lib/audit');
      await logAction(request, 'APPROVE_OFFLINE_PAYMENT', `Approved offline payment request ID ${id} of ${amount} L.S for subscriber ${sub.fullname}`);

      return NextResponse.json({ success: true });
    } catch (err) {
      await conn.rollback();
      conn.release();
      throw err;
    }
  } catch (error) {
    console.error('Offline payments PUT error:', error);
    return NextResponse.json({ error: 'خطأ في الخادم' }, { status: 500 });
  }
}
