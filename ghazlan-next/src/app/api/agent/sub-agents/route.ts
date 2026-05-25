import { NextResponse } from 'next/server';
import { query, execute } from '@/lib/db';
import { getSession, hashPassword } from '@/lib/auth';
import { RowDataPacket } from 'mysql2';

export async function GET() {
  try {
    const session = await getSession();
    if (!session || session.role !== 'agent') {
      return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
    }

    const rows = await query<Array<RowDataPacket>>(
      'SELECT id, username, full_name, phone, wallet_balance, is_active, created_at FROM users WHERE parent_agent_id = ? ORDER BY created_at DESC',
      [session.id]
    );

    return NextResponse.json({ subAgents: rows });
  } catch (error) {
    console.error('Subagents GET error:', error);
    return NextResponse.json({ error: 'خطأ في الخادم' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await getSession();
    if (!session || session.role !== 'agent') {
      return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
    }

    const data = await request.json();
    const { username, password, full_name, phone } = data;

    if (!username || !password || !full_name) {
      return NextResponse.json({ error: 'بيانات ناقصة' }, { status: 400 });
    }

    const existing = await query<Array<RowDataPacket>>(
      'SELECT id FROM users WHERE username = ?', [username]
    );
    if (existing.length > 0) {
      return NextResponse.json({ error: 'اسم المستخدم موجود مسبقاً' }, { status: 400 });
    }

    const hashedPassword = await hashPassword(password);
    
    await execute(
      'INSERT INTO users (username, password, full_name, role, phone, parent_agent_id, wallet_balance, is_active, credit_limit, commission_rate) VALUES (?, ?, ?, ?, ?, ?, 0, 1, 0, 0)',
      [username, hashedPassword, full_name, 'agent', phone || null, session.id]
    );

    const { logAction } = await import('@/lib/audit');
    await logAction(request, 'CREATE_SUB_AGENT', `Created sub-agent ${username} under agent ${session.username}`);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Subagents POST error:', error);
    return NextResponse.json({ error: 'خطأ في الخادم' }, { status: 500 });
  }
}
