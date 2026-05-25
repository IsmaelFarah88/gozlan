import { NextResponse } from 'next/server';
import { query, execute } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { RowDataPacket } from 'mysql2';

export async function GET(request: Request) {
  try {
    const user = await getSession();
    if (!user) {
      return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
    }

    // Ensure created_by column exists (schema migration for old databases)
    try {
      await execute('ALTER TABLE wallet_transactions ADD COLUMN created_by INT DEFAULT NULL AFTER reference_id');
    } catch { /* column already exists */ }

    // Ensure payment_method column exists
    try {
      await execute("ALTER TABLE wallet_transactions ADD COLUMN payment_method ENUM('cash', 'debt', 'bank_transfer') DEFAULT 'cash' AFTER description");
    } catch { /* column already exists */ }

    const { searchParams } = new URL(request.url);
    let userId = searchParams.get('user_id');
    const limit = searchParams.get('limit') || '20';

    // Security check: agents and subscribers can only view their own transactions
    if (user.role !== 'admin' && user.role !== 'employee') {
      userId = user.id.toString();
    }

    let sql: string;
    let params: any[];
    if (userId) {
      sql = `SELECT wt.*, u.full_name as user_name, target.full_name as target_name
             FROM wallet_transactions wt
             LEFT JOIN users u ON wt.created_by = u.id
             LEFT JOIN users target ON wt.user_id = target.id
             WHERE wt.user_id = ?
             ORDER BY wt.created_at DESC LIMIT ?`;
      params = [userId, parseInt(limit)];
    } else {
      sql = `SELECT wt.*, u.full_name as user_name, target.full_name as target_name
             FROM wallet_transactions wt
             LEFT JOIN users u ON wt.created_by = u.id
             LEFT JOIN users target ON wt.user_id = target.id
             ORDER BY wt.created_at DESC LIMIT ?`;
      params = [parseInt(limit)];
    }

    const rows = await query<Array<RowDataPacket>>(sql, params);

    return NextResponse.json({ transactions: rows });
  } catch (error) {
    console.error('Wallet transactions error:', error);
    return NextResponse.json({ error: 'خطأ في الخادم' }, { status: 500 });
  }
}
