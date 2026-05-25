import { NextResponse } from 'next/server';
import { query, execute } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { RowDataPacket } from 'mysql2';

export async function POST(request: Request) {
  try {
    const admin = await getSession();
    if (!admin || admin.role !== 'admin') {
      return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
    }

    // Ensure created_by column exists
    try {
      await execute('ALTER TABLE wallet_transactions ADD COLUMN created_by INT DEFAULT NULL AFTER reference_id');
    } catch { /* column already exists */ }

    // Ensure payment_method column exists
    try {
      await execute("ALTER TABLE wallet_transactions ADD COLUMN payment_method ENUM('cash', 'debt', 'bank_transfer') DEFAULT 'cash' AFTER description");
    } catch { /* column already exists */ }

    const data = await request.json();
    const { user_id, amount, description, payment_method } = data;

    if (!user_id || !amount || amount <= 0) {
      return NextResponse.json({ error: 'بيانات التحويل ناقصة' }, { status: 400 });
    }

    const targetUser = await query<Array<RowDataPacket>>(
      'SELECT id, wallet_balance FROM users WHERE id = ? AND is_active = 1',
      [user_id]
    );
    if (targetUser.length === 0) {
      return NextResponse.json({ error: 'المستخدم غير موجود' }, { status: 404 });
    }

    const currentBalance = parseFloat(targetUser[0].wallet_balance);
    const newBalance = currentBalance + amount;
    const payMethod = payment_method || 'cash';

    let defaultDesc = 'إيداع من المدير';
    if (payMethod === 'cash') defaultDesc = 'شحن نقدي (كاش)';
    else if (payMethod === 'debt') defaultDesc = 'شحن ذمم (دين)';
    else if (payMethod === 'bank_transfer') defaultDesc = 'حوالة بنكية / إلكترونية';

    await execute(
      `INSERT INTO wallet_transactions (user_id, type, amount, balance_before, balance_after, description, payment_method, created_by)
       VALUES (?, 'credit', ?, ?, ?, ?, ?, ?)`,
      [user_id, amount, currentBalance, newBalance, description || defaultDesc, payMethod, admin.id]
    );

    await execute('UPDATE users SET wallet_balance = ? WHERE id = ?', [newBalance, user_id]);

    return NextResponse.json({ success: true, new_balance: newBalance });
  } catch (error) {
    console.error('Transfer error:', error);
    return NextResponse.json({ error: 'خطأ في الخادم' }, { status: 500 });
  }
}
