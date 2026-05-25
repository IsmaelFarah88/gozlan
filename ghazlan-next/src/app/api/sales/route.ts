import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { RowDataPacket } from 'mysql2';

export async function GET(request: Request) {
  try {
    const user = await getSession();
    if (!user || user.role !== 'admin') {
      return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type') || 'today';

    let sql = '';
    let params: any[] = [];

    if (type === 'today') {
      sql = `SELECT s.*, u.full_name as payer_name
             FROM sales_log s
             LEFT JOIN users u ON s.paid_by = u.id
             WHERE s.renewal_date = CURDATE()
             ORDER BY s.id DESC`;
    } else if (type === 'month') {
      sql = `SELECT s.*, u.full_name as payer_name
             FROM sales_log s
             LEFT JOIN users u ON s.paid_by = u.id
             WHERE MONTH(s.renewal_date) = MONTH(CURDATE()) AND YEAR(s.renewal_date) = YEAR(CURDATE())
             ORDER BY s.id DESC`;
    } else if (type === 'monthly') {
      sql = `SELECT DATE_FORMAT(renewal_date, '%Y-%m') as month,
             COUNT(*) as count, SUM(amount_paid) as total, SUM(remaining_debt) as total_debt
             FROM sales_log
             GROUP BY DATE_FORMAT(renewal_date, '%Y-%m')
             ORDER BY month DESC`;
    } else if (type === 'export' && searchParams.get('date')) {
      sql = `SELECT s.*, sub.fullname as subscriber_name, sub.username as subscriber_username
             FROM sales_log s
             LEFT JOIN subscribers sub ON s.subscriber_id = sub.id
             WHERE s.renewal_date = ?
             ORDER BY s.id DESC`;
      params = [searchParams.get('date')];
    } else {
      sql = `SELECT s.*, u.full_name as payer_name, sub.fullname as subscriber_name
             FROM sales_log s
             LEFT JOIN users u ON s.paid_by = u.id
             LEFT JOIN subscribers sub ON s.subscriber_id = sub.id
             ORDER BY s.id DESC LIMIT 100`;
    }

    const rows = await query<Array<RowDataPacket>>(sql, params);

    if (type === 'monthly') {
      return NextResponse.json({ months: rows });
    }

    // Totals
    const total = rows.reduce((sum: number, r: any) => sum + Number(r.amount_paid || 0), 0);
    const totalDebt = rows.reduce((sum: number, r: any) => sum + Number(r.remaining_debt || 0), 0);

    return NextResponse.json({ sales: rows, total, total_debt: totalDebt });
  } catch (error) {
    console.error('Sales report error:', error);
    return NextResponse.json({ error: 'خطأ في الخادم' }, { status: 500 });
  }
}
