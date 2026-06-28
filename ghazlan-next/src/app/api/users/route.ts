import { NextResponse } from 'next/server';
import { query, execute } from '@/lib/db';
import { getSession, hashPassword } from '@/lib/auth';
import { RowDataPacket } from 'mysql2';

export async function GET(request: Request) {
  try {
    try {
      await execute("ALTER TABLE users ADD COLUMN credit_limit DECIMAL(12,2) DEFAULT 0.00");
    } catch (_) {}
    try {
      await execute("ALTER TABLE users ADD COLUMN commission_rate DECIMAL(5,2) DEFAULT 0.00");
    } catch (_) {}

    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const role = searchParams.get('role');
    const search = searchParams.get('search');

    // Non-admin users can only list admin users (for finding who to chat with)
    if (session.role !== 'admin') {
      if (role !== 'admin') {
        return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
      }
      const rows = await query<Array<RowDataPacket>>(
        "SELECT id, username, full_name, role FROM users WHERE role = 'admin' ORDER BY created_at DESC"
      );
      return NextResponse.json({ users: rows });
    }

    let sql = 'SELECT id, username, full_name, role, phone, email, wallet_balance, is_active, credit_limit, commission_rate, created_at FROM users';
    const conditions: string[] = [];
    const params: any[] = [];

    if (role) {
      conditions.push('role = ?');
      params.push(role);
    }

    if (search) {
      conditions.push('(full_name LIKE ? OR username LIKE ? OR phone LIKE ?)');
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    if (conditions.length > 0) {
      sql += ' WHERE ' + conditions.join(' AND ');
    }

    sql += ' ORDER BY created_at DESC';

    const rows = await query<Array<RowDataPacket>>(sql, params);
    return NextResponse.json({ users: rows });
  } catch (error) {
    console.error('Users error:', error);
    return NextResponse.json({ error: 'خطأ في الخادم' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    try {
      await execute("ALTER TABLE users ADD COLUMN credit_limit DECIMAL(12,2) DEFAULT 0.00");
    } catch (_) {}
    try {
      await execute("ALTER TABLE users ADD COLUMN commission_rate DECIMAL(5,2) DEFAULT 0.00");
    } catch (_) {}

    const admin = await getSession();
    if (!admin || admin.role !== 'admin') {
      return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
    }

    const data = await request.json();
    const { username, password, full_name, role, phone, credit_limit, commission_rate } = data;

    if (!username || !password || !full_name || !role) {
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
      'INSERT INTO users (username, password, full_name, role, phone, wallet_balance, is_active, credit_limit, commission_rate) VALUES (?, ?, ?, ?, ?, 0, 1, ?, ?)',
      [username, hashedPassword, full_name, role, phone || null, credit_limit || 0, commission_rate || 0]
    );

    const { logAction } = await import('@/lib/audit');
    await logAction(request, 'CREATE_USER', `Created user ${username} with role ${role}`);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Create user error:', error);
    return NextResponse.json({ error: 'خطأ في الخادم' }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const admin = await getSession();
    if (!admin || admin.role !== 'admin') {
      return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
    }

    const data = await request.json();
    const { id, full_name, phone, credit_limit, commission_rate, is_active } = data;

    if (!id) {
      return NextResponse.json({ error: 'معرف المستخدم مطلوب' }, { status: 400 });
    }

    await execute(
      `UPDATE users SET
        full_name = ?,
        phone = ?,
        credit_limit = ?,
        commission_rate = ?,
        is_active = ?
       WHERE id = ?`,
      [
        full_name,
        phone || null,
        credit_limit !== undefined ? credit_limit : 0,
        commission_rate !== undefined ? commission_rate : 0,
        is_active !== undefined ? is_active : 1,
        id
      ]
    );

    const { logAction } = await import('@/lib/audit');
    await logAction(request, 'UPDATE_USER', `Updated user ID ${id}: Name=${full_name}, CreditLimit=${credit_limit}, CommRate=${commission_rate}, Active=${is_active}`);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Update user error:', error);
    return NextResponse.json({ error: 'خطأ في الخادم' }, { status: 500 });
  }
}
