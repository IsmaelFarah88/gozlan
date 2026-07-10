import { NextResponse } from 'next/server';
import { query, execute } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { RowDataPacket } from 'mysql2';

export async function GET(request: Request) {
  try {
    const user = await getSession();
    if (!user || !['admin', 'employee', 'agent'].includes(user.role)) {
      return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const subscriber_id = searchParams.get('subscriber_id');
    const paid_by = searchParams.get('paid_by');

    let sql = `
      SELECT b.*, s.fullname as subscriber_name, s.username as subscriber_username,
             u.full_name as payer_name
      FROM bills b
      LEFT JOIN subscribers s ON b.subscriber_id = s.id
      LEFT JOIN users u ON b.paid_by = u.id
    `;
    const conditions: string[] = [];
    const params: any[] = [];

    if (status) {
      conditions.push('b.status = ?');
      params.push(status);
    }

    if (subscriber_id) {
      conditions.push('b.subscriber_id = ?');
      params.push(subscriber_id);
    }

    // Security check: agents can only view their own paid bills
    if (user.role === 'agent') {
      conditions.push('b.paid_by = ?');
      params.push(user.id);
    } else if (paid_by) {
      conditions.push('b.paid_by = ?');
      params.push(paid_by);
    }

    if (conditions.length > 0) {
      sql += ' WHERE ' + conditions.join(' AND ');
    }

    sql += ' ORDER BY b.created_at DESC LIMIT 50';

    const rows = await query<Array<RowDataPacket>>(sql, params);
    return NextResponse.json({ bills: rows });
  } catch (error) {
    console.error('Bills error:', error);
    return NextResponse.json({ error: 'خطأ في الخادم' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const user = await getSession();
    if (!user || !['admin', 'employee', 'agent'].includes(user.role)) {
      return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
    }

    const data = await request.json();
    const { subscriber_id, amount, notes } = data;

    if (!subscriber_id || !amount) {
      return NextResponse.json({ error: 'بيانات الفاتورة ناقصة' }, { status: 400 });
    }

    const subscriber = await query<Array<RowDataPacket>>(
      'SELECT * FROM subscribers WHERE id = ?',
      [subscriber_id]
    );
    if (subscriber.length === 0) {
      return NextResponse.json({ error: 'المشترك غير موجود' }, { status: 404 });
    }

    const result = await execute(
      `INSERT INTO bills (subscriber_id, amount, amount_paid, status, due_date, notes, paid_by, paid_from)
       VALUES (?, ?, 0, 'pending', DATE_ADD(CURDATE(), INTERVAL 30 DAY), ?, ?, NULL)`,
      [subscriber_id, amount, notes, user.id]
    );

    const sub = subscriber[0];
    if (sub.user_id) {
      await execute(
        `INSERT INTO notifications (user_id, type, title, message, link)
         VALUES (?, 'bill', '📄 فاتورة جديدة مستحقة', ?, '/subscriber/billing')`,
        [sub.user_id, `تم إصدار فاتورة جديدة بقيمة ${Number(amount).toLocaleString('ar-SA')} ل.س مستحقة الدفع.`]
      );
    }

    return NextResponse.json({ success: true, id: result.insertId });
  } catch (error) {
    console.error('Create bill error:', error);
    return NextResponse.json({ error: 'خطأ في الخادم' }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const user = await getSession();
    if (!user || user.role !== 'admin') {
      return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
    }

    const data = await request.json();
    const { id, amount, amount_paid, status, paid_from, notes } = data;

    if (!id) {
      return NextResponse.json({ error: 'معرف الفاتورة مطلوب' }, { status: 400 });
    }

    const { getPool } = await import('@/lib/db');
    const pool = getPool();
    const conn = await pool.getConnection();

    try {
      await conn.beginTransaction();

      // Verify bill exists
      const [billRows] = await conn.execute<RowDataPacket[]>(
        'SELECT * FROM bills WHERE id = ? FOR UPDATE',
        [id]
      );
      if (billRows.length === 0) {
        await conn.rollback();
        conn.release();
        return NextResponse.json({ error: 'الفاتورة غير موجودة' }, { status: 404 });
      }

      const oldBill = billRows[0];

      // Check if bill is changing from 'paid' to 'cancelled'
      if (status === 'cancelled' && oldBill.status === 'paid') {
        const refundAmount = Number(oldBill.amount_paid || 0);
        const payerId = oldBill.paid_by;

        if (refundAmount > 0 && payerId) {
          // 1. Refund the Payer's wallet balance
          const [payerRows] = await conn.execute<RowDataPacket[]>(
            'SELECT wallet_balance, full_name FROM users WHERE id = ? FOR UPDATE',
            [payerId]
          );
          if (payerRows.length > 0) {
            const currentPayerBal = Number(payerRows[0].wallet_balance || 0);
            const newPayerBal = currentPayerBal + refundAmount;
            
            await conn.execute(
              'UPDATE users SET wallet_balance = ? WHERE id = ?',
              [newPayerBal, payerId]
            );

            // Fetch subscriber name
            let subName = 'المشترك';
            const [subRows] = await conn.execute<RowDataPacket[]>(
              'SELECT fullname FROM subscribers WHERE id = ?',
              [oldBill.subscriber_id]
            );
            if (subRows.length > 0) {
              subName = subRows[0].fullname;
            }

            await conn.execute(
              `INSERT INTO wallet_transactions (user_id, type, amount, balance_before, balance_after, description, reference_type, created_by)
               VALUES (?, 'credit', ?, ?, ?, ?, 'refund', ?)`,
              [payerId, refundAmount, currentPayerBal, newPayerBal, `استرداد قيمة الفاتورة الملغاة رقم ${id} للمشترك ${subName}`, user.id]
            );
          }

          // 2. Deduct from Admin's wallet balance (if payer is not admin, or if cash was received)
          const [adminRows] = await conn.execute<RowDataPacket[]>(
            'SELECT id, wallet_balance FROM users WHERE role = ? LIMIT 1 FOR UPDATE',
            ['admin']
          );
          if (adminRows.length > 0) {
            const adminId = adminRows[0].id;
            if (adminId !== payerId || oldBill.paid_from === 'cash') {
              const currentAdminBal = Number(adminRows[0].wallet_balance || 0);
              const newAdminBal = currentAdminBal - refundAmount;

              await conn.execute(
                'UPDATE users SET wallet_balance = ? WHERE id = ?',
                [newAdminBal, adminId]
              );

              await conn.execute(
                `INSERT INTO wallet_transactions (user_id, type, amount, balance_before, balance_after, description, reference_type, created_by)
                 VALUES (?, 'debit', ?, ?, ?, ?, 'refund', ?)`,
                [adminId, refundAmount, currentAdminBal, newAdminBal, `خصم استرداد قيمة الفاتورة الملغاة رقم ${id}`, user.id]
              );
            }
          }
        }
      }

      // Update the bill
      await conn.execute(
        `UPDATE bills 
         SET amount = ?, amount_paid = ?, status = ?, paid_from = ?, notes = ?
         WHERE id = ?`,
        [amount, amount_paid, status, paid_from, notes, id]
      );

      await conn.commit();
      conn.release();

      return NextResponse.json({ success: true, message: 'تم تحديث الفاتورة بنجاح واسترداد المبلغ' });
    } catch (err: any) {
      await conn.rollback();
      conn.release();
      throw err;
    }
  } catch (error: any) {
    console.error('Update bill error:', error);
    return NextResponse.json({ error: 'خطأ في الخادم: ' + error.message }, { status: 500 });
  }
}

