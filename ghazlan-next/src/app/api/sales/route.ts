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
    const agentId = searchParams.get('agent_id');
    const subscriberId = searchParams.get('subscriber_id');

    if (type === 'monthly') {
      let monthlySql = `SELECT DATE_FORMAT(renewal_date, '%Y-%m') as month,
                 COUNT(*) as count, SUM(amount_paid) as total, SUM(remaining_debt) as total_debt
                 FROM sales_log s`;
      const monthlyConditions: string[] = [];
      const monthlyParams: any[] = [];

      if (agentId) {
        monthlyConditions.push('s.paid_by = ?');
        monthlyParams.push(agentId);
      }
      if (subscriberId) {
        monthlyConditions.push('s.subscriber_id = ?');
        monthlyParams.push(subscriberId);
      }

      const startDate = searchParams.get('start_date');
      const endDate = searchParams.get('end_date');
      if (startDate) {
        monthlyConditions.push('s.renewal_date >= ?');
        monthlyParams.push(startDate);
      }
      if (endDate) {
        monthlyConditions.push('s.renewal_date <= ?');
        monthlyParams.push(endDate);
      }

      if (monthlyConditions.length > 0) {
        monthlySql += ' WHERE ' + monthlyConditions.join(' AND ');
      }

      monthlySql += ` GROUP BY DATE_FORMAT(renewal_date, '%Y-%m') ORDER BY month DESC`;
      
      const rows = await query<Array<RowDataPacket>>(monthlySql, monthlyParams);
      return NextResponse.json({ months: rows });
    }

    let sql = `SELECT s.*, u.full_name as payer_name, sub.fullname as subscriber_name, sub.username as subscriber_username
           FROM sales_log s
           LEFT JOIN users u ON s.paid_by = u.id
           LEFT JOIN subscribers sub ON s.subscriber_id = sub.id`;
    
    const conditions: string[] = [];
    const params: any[] = [];

    if (type === 'today') {
      conditions.push('s.renewal_date = CURDATE()');
    } else if (type === 'month') {
      conditions.push('MONTH(s.renewal_date) = MONTH(CURDATE()) AND YEAR(s.renewal_date) = YEAR(CURDATE())');
    } else if (type === 'custom') {
      const startDate = searchParams.get('start_date');
      const endDate = searchParams.get('end_date');
      if (startDate) {
        conditions.push('s.renewal_date >= ?');
        params.push(startDate);
      }
      if (endDate) {
        conditions.push('s.renewal_date <= ?');
        params.push(endDate);
      }
    } else if (type === 'export' && searchParams.get('date')) {
      conditions.push('s.renewal_date = ?');
      params.push(searchParams.get('date'));
    }

    if (agentId) {
      conditions.push('s.paid_by = ?');
      params.push(agentId);
    }

    if (subscriberId) {
      conditions.push('s.subscriber_id = ?');
      params.push(subscriberId);
    }

    if (conditions.length > 0) {
      sql += ' WHERE ' + conditions.join(' AND ');
    }

    sql += ' ORDER BY s.id DESC';
    if (type !== 'today' && type !== 'month' && !agentId && !subscriberId) {
      sql += ' LIMIT 100';
    }

    const rows = await query<Array<RowDataPacket>>(sql, params);

    // Totals
    const total = rows.reduce((sum: number, r: any) => sum + Number(r.amount_paid || 0), 0);
    const totalDebt = rows.reduce((sum: number, r: any) => sum + Number(r.remaining_debt || 0), 0);

    return NextResponse.json({ sales: rows, total, total_debt: totalDebt });
  } catch (error) {
    console.error('Sales report error:', error);
    return NextResponse.json({ error: 'خطأ في الخادم' }, { status: 500 });
  }
}
