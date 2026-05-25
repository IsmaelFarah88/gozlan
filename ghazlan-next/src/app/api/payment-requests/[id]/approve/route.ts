import { NextResponse } from 'next/server';
import { query, execute } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { RowDataPacket } from 'mysql2';

const CREATE_TABLE_SQL = `CREATE TABLE IF NOT EXISTS payment_requests (
  id INT AUTO_INCREMENT PRIMARY KEY,
  subscriber_id INT,
  subscriber_name VARCHAR(100),
  amount DECIMAL(12,2) NOT NULL,
  agent_id INT NOT NULL,
  agent_name VARCHAR(100),
  status ENUM('pending', 'approved', 'rejected') DEFAULT 'pending',
  bill_id INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (agent_id) REFERENCES users(id) ON DELETE CASCADE
)`;

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const params = await context.params;
  try {
    const admin = await getSession();
    if (!admin || admin.role !== 'admin') {
      return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
    }

    // Ensure table exists
    await execute(CREATE_TABLE_SQL);

    const reqs = await query<Array<RowDataPacket>>(
      'SELECT * FROM payment_requests WHERE id = ? AND status = ?',
      [params.id, 'pending']
    );
    if (reqs.length === 0) {
      return NextResponse.json({ error: 'الطلب غير موجود أو تم معالجته مسبقاً' }, { status: 404 });
    }

    const pr = reqs[0];

    if (!pr.subscriber_id) {
      // Try searching again by name
      const subs = await query<Array<RowDataPacket>>(
        'SELECT id, fullname FROM subscribers WHERE fullname = ? OR username = ? OR phone = ? LIMIT 1',
        [pr.subscriber_name, pr.subscriber_name, pr.subscriber_name]
      );
      if (subs.length === 0) {
        return NextResponse.json({ error: 'المشترك غير موجود في النظام' }, { status: 400 });
      }
      pr.subscriber_id = subs[0].id;
    }

    const { processPayment } = require('@/lib/billing');
    const result = await processPayment({
      subscriber_id: pr.subscriber_id,
      amount: Number(pr.amount),
      paidBy: pr.agent_id,
      paidByName: pr.agent_name,
      payFrom: 'wallet',
      notes: `دفع عبر طلب وكيل #${pr.id}`,
    });

    if (!result.success) {
      let errMessage = result.error || 'فشلت معالجة عملية الدفع';
      if (result.error === 'رصيد المحفظة غير كافٍ') {
        errMessage = 'رصيد محفظة الوكيل غير كافٍ لإتمام هذه العملية';
      }
      return NextResponse.json({ error: errMessage }, { status: 400 });
    }

    // Update payment request
    await execute(
      'UPDATE payment_requests SET status = ?, bill_id = ? WHERE id = ?',
      ['approved', result.bill_id, params.id]
    );

    // Notify agent
    await execute(
      `INSERT INTO notifications (user_id, type, title, message, link)
       VALUES (?, 'payment_approved', '✅ تم الدفع وخصم المبلغ', ?, '/agent/billing')`,
      [pr.agent_id, `تمت الموافقة على طلب الدفع للمشترك ${pr.subscriber_name} بقيمة ${Number(pr.amount).toLocaleString('ar-SA')} ل.س وتم خصم المبلغ من محفظتك.`]
    );

    return NextResponse.json({
      success: true,
      message: '✅ تمت الموافقة وإتمام الدفع',
      bill_id: result.bill_id,
      remaining_debt: result.remaining_debt,
    });
  } catch (error) {
    console.error('Approve payment request error:', error);
    return NextResponse.json({ error: 'خطأ في الخادم' }, { status: 500 });
  }
}
