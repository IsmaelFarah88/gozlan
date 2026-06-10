import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { RowDataPacket } from 'mysql2';

export async function GET() {
  try {
    const user = await getSession();
    if (!user || user.role !== 'admin') {
      return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
    }

    // 1. Total agents balance
    let totalAgentsBalance = 0;
    try {
      const agentsBalance = await query<Array<RowDataPacket>>(
        "SELECT SUM(wallet_balance) as total FROM users WHERE role = 'agent'"
      );
      totalAgentsBalance = Number(agentsBalance[0]?.total || 0);
    } catch (e) {
      console.error('agentsBalance query failed:', e);
    }

    // 2. Total subscribers debt
    let totalSubscribersDebt = 0;
    try {
      const subscribersDebt = await query<Array<RowDataPacket>>(
        "SELECT SUM(remaining_debt) as total FROM subscribers"
      );
      totalSubscribersDebt = Number(subscribersDebt[0]?.total || 0);
    } catch (e) {
      console.error('subscribersDebt query failed:', e);
    }

    // 3. Sales today
    let totalSalesToday = 0;
    try {
      const salesToday = await query<Array<RowDataPacket>>(
        "SELECT SUM(amount_paid) as total FROM sales_log WHERE renewal_date = CURDATE()"
      );
      totalSalesToday = Number(salesToday[0]?.total || 0);
    } catch (e) {
      console.error('salesToday query failed:', e);
    }

    // 4. Sales this month
    let totalSalesMonth = 0;
    try {
      const salesMonth = await query<Array<RowDataPacket>>(
        "SELECT SUM(amount_paid) as total FROM sales_log WHERE MONTH(renewal_date) = MONTH(CURDATE()) AND YEAR(renewal_date) = YEAR(CURDATE())"
      );
      totalSalesMonth = Number(salesMonth[0]?.total || 0);
    } catch (e) {
      console.error('salesMonth query failed:', e);
    }

    // 5. Pending payment requests count
    let pendingPaymentRequests = 0;
    try {
      const prResult = await query<Array<RowDataPacket>>(
        "SELECT COUNT(*) as count FROM payment_requests WHERE status = 'pending'"
      );
      pendingPaymentRequests = Number(prResult[0]?.count || 0);
    } catch (e) {
      console.log('payment_requests table might not exist yet');
    }

    // 6. Pending offline payments count
    let pendingOfflinePayments = 0;
    try {
      const opResult = await query<Array<RowDataPacket>>(
        "SELECT COUNT(*) as count FROM offline_payments WHERE status = 'pending'"
      );
      pendingOfflinePayments = Number(opResult[0]?.count || 0);
    } catch (e) {
      console.log('offline_payments table might not exist yet');
    }

    // 7. Subscriber counts
    let totalSubscribers = 0;
    let activeSubscribers = 0;
    try {
      const subCounts = await query<Array<RowDataPacket>>(
        "SELECT COUNT(*) as total, SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) as active FROM subscribers"
      );
      totalSubscribers = Number(subCounts[0]?.total || 0);
      activeSubscribers = Number(subCounts[0]?.active || 0);
    } catch (e) {
      console.error('subCounts query failed:', e);
    }

    return NextResponse.json({
      total_agents_balance: totalAgentsBalance,
      total_subscribers_debt: totalSubscribersDebt,
      sales_today: totalSalesToday,
      sales_month: totalSalesMonth,
      pending_payment_requests: pendingPaymentRequests,
      pending_offline_payments: pendingOfflinePayments,
      total_subscribers: totalSubscribers,
      active_subscribers: activeSubscribers
    });
  } catch (error) {
    console.error('Financial summary API error:', error);
    return NextResponse.json({ error: 'خطأ في الخادم الداخلي' }, { status: 500 });
  }
}
