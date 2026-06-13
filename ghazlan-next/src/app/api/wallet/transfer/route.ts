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
    const { user_id, amount, description, payment_method, action } = data; // action: 'deposit' | 'withdraw'

    if (!user_id || !amount || amount <= 0) {
      return NextResponse.json({ error: 'بيانات العملية ناقصة' }, { status: 400 });
    }

    const { getPool } = await import('@/lib/db');
    const conn = await getPool().getConnection();
    
    try {
      await conn.beginTransaction();

      const act = action || 'deposit';

      // 1. Get admin's wallet balance
      const [adminRows] = await conn.execute<RowDataPacket[]>(
        'SELECT wallet_balance FROM users WHERE id = ? FOR UPDATE',
        [admin.id]
      );
      if (adminRows.length === 0) {
        await conn.rollback();
        conn.release();
        return NextResponse.json({ error: 'حساب المدير غير موجود' }, { status: 404 });
      }
      const adminBal = parseFloat(adminRows[0].wallet_balance || 0);

      if (act === 'deposit') {
        if (adminBal < amount) {
          await conn.rollback();
          conn.release();
          return NextResponse.json({ error: 'رصيد محفظة المدير غير كافٍ لإجراء التحويل' }, { status: 400 });
        }
      }

      // 2. Get target user's wallet balance
      const [targetRows] = await conn.execute<RowDataPacket[]>(
        'SELECT id, wallet_balance, full_name FROM users WHERE id = ? AND is_active = 1 FOR UPDATE',
        [user_id]
      );
      if (targetRows.length === 0) {
        await conn.rollback();
        conn.release();
        return NextResponse.json({ error: 'المستخدم المستهدف غير موجود أو غير نشط' }, { status: 404 });
      }
      const targetUserObj = targetRows[0];
      const currentBalance = parseFloat(targetUserObj.wallet_balance || 0);

      let newBalance: number;
      let adminNewBalance: number;
      const payMethod = payment_method || 'cash';

      let defaultDesc = '';
      if (act === 'deposit') {
        newBalance = currentBalance + amount;
        adminNewBalance = adminBal - amount;
        if (payMethod === 'cash') defaultDesc = `شحن نقدي (كاش) للمشترك/الوكيل ${targetUserObj.full_name}`;
        else if (payMethod === 'debt') defaultDesc = `شحن ذمم (دين) للمشترك/الوكيل ${targetUserObj.full_name}`;
        else if (payMethod === 'bank_transfer') defaultDesc = `حوالة بنكية للمشترك/الوكيل ${targetUserObj.full_name}`;
      } else {
        newBalance = currentBalance - amount;
        adminNewBalance = adminBal + amount;
        if (payMethod === 'cash') defaultDesc = `سحب نقدي (كاش) من المشترك/الوكيل ${targetUserObj.full_name}`;
        else if (payMethod === 'debt') defaultDesc = `تسوية ذمم (خصم دين) للمشترك/الوكيل ${targetUserObj.full_name}`;
        else if (payMethod === 'bank_transfer') defaultDesc = `سحب حوالة بنكية من المشترك/الوكيل ${targetUserObj.full_name}`;
      }

      // 3. Update target user balance & insert transaction
      await conn.execute('UPDATE users SET wallet_balance = ? WHERE id = ?', [newBalance, user_id]);
      await conn.execute(
        `INSERT INTO wallet_transactions (user_id, type, amount, balance_before, balance_after, description, payment_method, created_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [user_id, act === 'deposit' ? 'credit' : 'debit', amount, currentBalance, newBalance, description || defaultDesc, payMethod, admin.id]
      );

      // 4. Update admin balance & insert transaction
      await conn.execute('UPDATE users SET wallet_balance = ? WHERE id = ?', [adminNewBalance, admin.id]);
      await conn.execute(
        `INSERT INTO wallet_transactions (user_id, type, amount, balance_before, balance_after, description, payment_method, created_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [admin.id, act === 'deposit' ? 'debit' : 'credit', amount, adminBal, adminNewBalance, `${act === 'deposit' ? 'تحويل رصيد إلى' : 'سحب رصيد من'} ${targetUserObj.full_name}: ${description || defaultDesc}`, payMethod, admin.id]
      );

      await conn.commit();
      conn.release();

      return NextResponse.json({ success: true, new_balance: newBalance });
    } catch (err) {
      await conn.rollback();
      conn.release();
      throw err;
    }
  } catch (error) {
    console.error('Transfer error:', error);
    return NextResponse.json({ error: 'خطأ في الخادم' }, { status: 500 });
  }
}
