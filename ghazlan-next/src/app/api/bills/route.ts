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

    // Verify bill exists
    const billRows = await query<Array<any>>(
      'SELECT * FROM bills WHERE id = ?',
      [id]
    );
    if (billRows.length === 0) {
      return NextResponse.json({ error: 'الفاتورة غير موجودة' }, { status: 404 });
    }

    // Update the bill
    await execute(
      `UPDATE bills 
       SET amount = ?, amount_paid = ?, status = ?, paid_from = ?, notes = ?
       WHERE id = ?`,
      [amount, amount_paid, status, paid_from, notes, id]
    );

    return NextResponse.json({ success: true, message: 'تم تحديث الفاتورة بنجاح' });
  } catch (error: any) {
    console.error('Update bill error:', error);
    return NextResponse.json({ error: 'خطأ في الخادم: ' + error.message }, { status: 500 });
  }
}

