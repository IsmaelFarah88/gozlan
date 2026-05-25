import { NextResponse } from 'next/server';
import { query, execute, getPool } from '@/lib/db';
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

// POST - Agent creates a payment request
export async function POST(request: Request) {
  try {
    const user = await getSession();
    if (!user || user.role !== 'agent') {
      return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
    }

    const { subscriber_name, amount } = await request.json();

    if (!subscriber_name || !amount || amount <= 0) {
      return NextResponse.json({ error: 'البيانات ناقصة' }, { status: 400 });
    }

    // Ensure table exists
    await execute(CREATE_TABLE_SQL);

    // Try to find matching subscriber
    const subs = await query<Array<RowDataPacket>>(
      'SELECT id, fullname FROM subscribers WHERE fullname LIKE ? OR username LIKE ? OR phone LIKE ? LIMIT 5',
      [`%${subscriber_name}%`, `%${subscriber_name}%`, `%${subscriber_name}%`]
    );

    // Use first match, or null if not found
    const subscriber = subs.length > 0 ? subs[0] : null;

    const result = await execute(
      `INSERT INTO payment_requests (subscriber_id, subscriber_name, amount, agent_id, agent_name, status)
       VALUES (?, ?, ?, ?, ?, 'pending')`,
      [subscriber?.id || null, subscriber_name, Number(amount), user.id, user.full_name]
    );

    // Notify admin
    const subDisplay = subscriber ? `${subscriber.fullname}` : `"${subscriber_name}" (لم يتم العثور عليه)`;
    await execute(
      `INSERT INTO notifications (user_id, type, title, message, link)
       VALUES ((SELECT id FROM users WHERE role = 'admin' LIMIT 1), 'payment_request', '💰 طلب دفع جديد', ?, '/admin/payment-requests')`,
      [`طلب دفع بقيمة ${Number(amount).toLocaleString('ar-SA')} ل.س للمشترك ${subDisplay} بواسطة ${user.full_name}`]
    );

    return NextResponse.json({ success: true, id: result.insertId });
  } catch (error) {
    console.error('Create payment request error:', error);
    return NextResponse.json({ error: 'خطأ في الخادم' }, { status: 500 });
  }
}

// GET - Admin lists all / Agent lists own requests
export async function GET(request: Request) {
  try {
    const user = await getSession();
    if (!user || !['admin', 'agent'].includes(user.role)) {
      return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status') || '';
    const agentId = searchParams.get('agent_id') || '';

    // Ensure table exists
    await execute(CREATE_TABLE_SQL);

    let sql = 'SELECT * FROM payment_requests';
    const params: any[] = [];
    const conditions: string[] = [];

    if (user.role === 'agent') {
      conditions.push('agent_id = ?');
      params.push(user.id);
    }

    if (user.role === 'admin' && agentId) {
      conditions.push('agent_id = ?');
      params.push(agentId);
    }

    if (status) {
      conditions.push('status = ?');
      params.push(status);
    }

    if (conditions.length > 0) {
      sql += ' WHERE ' + conditions.join(' AND ');
    }

    sql += ' ORDER BY created_at DESC LIMIT 50';

    const rows = await query<Array<RowDataPacket>>(sql, params);

    return NextResponse.json({ requests: rows });
  } catch (error) {
    console.error('Payment requests error:', error);
    return NextResponse.json({ requests: [] });
  }
}
