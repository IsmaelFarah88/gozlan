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

    await execute(
      'UPDATE payment_requests SET status = ? WHERE id = ?',
      ['rejected', params.id]
    );

    // Notify agent
    await execute(
      `INSERT INTO notifications (user_id, type, title, message, link)
       VALUES (?, 'payment_rejected', '❌ تم رفض الطلب', ?, '/agent/billing')`,
      [pr.agent_id, `تم رفض طلب الدفع للمشترك ${pr.subscriber_name} بقيمة ${Number(pr.amount).toLocaleString('ar-SA')} ل.س`]
    );

    return NextResponse.json({ success: true, message: '❌ تم رفض الطلب' });
  } catch (error) {
    console.error('Reject payment request error:', error);
    return NextResponse.json({ error: 'خطأ في الخادم' }, { status: 500 });
  }
}
