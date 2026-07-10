import { query, execute } from '@/lib/db';
import { RowDataPacket, ResultSetHeader } from 'mysql2';

export function getNextBillingDate(currentExpiry: string): string {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const expiry = new Date(currentExpiry);
  const billingDay = expiry.getDate();

  if (expiry > today) {
    expiry.setMonth(expiry.getMonth() + 1);
    if (expiry.getDate() !== billingDay) {
      expiry.setDate(0);
    }
    return expiry.toISOString().split('T')[0];
  }

  let next = new Date(today.getFullYear(), today.getMonth(), billingDay);
  if (next <= today) {
    next = new Date(today.getFullYear(), today.getMonth() + 1, billingDay);
  }
  if (next.getDate() !== billingDay) {
    next = new Date(next.getFullYear(), next.getMonth() + 1, 0);
  }
  return next.toISOString().split('T')[0];
}

export async function activateMikroTik(
  serverId: number | null | undefined,
  username: string
): Promise<boolean> {
  if (!serverId) return false;
  try {
    const { setSecretEnabled } = require('@/lib/mikrotik');
    return await setSecretEnabled(serverId, username, true);
  } catch {
    return false;
  }
}

export async function processPayment(data: {
  subscriber_id: number;
  amount: number;
  paidBy: number;
  paidByName: string;
  payFrom: 'wallet' | 'cash' | 'debt' | 'subscriber_wallet';
  notes?: string;
}): Promise<{
  success: boolean;
  error?: string;
  bill_id?: number;
  remaining_debt?: number;
  mikrotik_activated?: boolean;
}> {
  // Ensure created_by column exists (schema migration for old databases)
  try {
    await execute('ALTER TABLE wallet_transactions ADD COLUMN created_by INT DEFAULT NULL AFTER reference_id');
  } catch { /* column already exists */ }

  // Ensure paid_from column supports 'debt' and 'subscriber_wallet'
  try {
    await execute("ALTER TABLE bills MODIFY COLUMN paid_from ENUM('wallet', 'cash', 'debt', 'subscriber_wallet') DEFAULT 'wallet'");
  } catch { /* column already updated */ }

  const conn = await (await import('@/lib/db')).getPool().getConnection();
  try {
    const [subs] = await conn.execute<RowDataPacket[]>('SELECT * FROM subscribers WHERE id = ?', [data.subscriber_id]);
    if (subs.length === 0) {
      return { success: false, error: 'المشترك غير موجود' };
    }
    const sub = subs[0];
    const oldDebt = Number(sub.remaining_debt || 0);
    const price = Number(sub.price);
    const payment = Number(data.amount);

    // Accumulate remaining_debt: old debt + price - payment (can go negative = overpaid credit)
    const newDebt = Math.max(0, oldDebt + price - payment);

    await conn.beginTransaction();

    // If wallet payment, deduct from user's wallet
    if (data.payFrom === 'wallet') {
      const [userRow] = await conn.execute<RowDataPacket[]>('SELECT wallet_balance FROM users WHERE id = ?', [data.paidBy]);
      const balance = Number(userRow[0]?.wallet_balance || 0);
      if (balance < payment) {
        await conn.rollback();
        return { success: false, error: 'رصيد المحفظة غير كافٍ' };
      }
      const newBalance = balance - payment;
      await conn.execute('UPDATE users SET wallet_balance = ? WHERE id = ?', [newBalance, data.paidBy]);
      await conn.execute(
        `INSERT INTO wallet_transactions (user_id, type, amount, balance_before, balance_after, description, reference_type, created_by)
         VALUES (?, 'debit', ?, ?, ?, ?, 'bill_payment', ?)`,
        [data.paidBy, payment, balance, newBalance, `دفع فاتورة ${sub.fullname}`, data.paidBy]
      );
    }

    // If subscriber_wallet payment, deduct from subscriber's own wallet
    if (data.payFrom === 'subscriber_wallet') {
      if (!sub.user_id) {
        await conn.rollback();
        return { success: false, error: 'المشترك لا يملك حساب مستخدم مرتبط بالمحفظة' };
      }
      const [subUserRow] = await conn.execute<RowDataPacket[]>('SELECT wallet_balance FROM users WHERE id = ?', [sub.user_id]);
      const balance = Number(subUserRow[0]?.wallet_balance || 0);
      if (balance < payment) {
        await conn.rollback();
        return { success: false, error: 'رصيد محفظة المشترك غير كافٍ' };
      }
      const newBalance = balance - payment;
      await conn.execute('UPDATE users SET wallet_balance = ? WHERE id = ?', [newBalance, sub.user_id]);
      await conn.execute(
        `INSERT INTO wallet_transactions (user_id, type, amount, balance_before, balance_after, description, reference_type, created_by)
         VALUES (?, 'debit', ?, ?, ?, ?, 'bill_payment', ?)`,
        [sub.user_id, payment, balance, newBalance, `تجديد اشتراك الباقة: ${sub.plan_name || 'اشتراك'} (من محفظة المشترك)`, data.paidBy]
      );
    }

    // Credit then Debit the subscriber's wallet for transaction documentation (only if not paid from subscriber_wallet directly)
    if (payment > 0 && sub.user_id && data.payFrom !== 'subscriber_wallet') {
      // 1. Credit (deposit)
      const [subUserRow] = await conn.execute<RowDataPacket[]>('SELECT wallet_balance FROM users WHERE id = ?', [sub.user_id]);
      const subBalanceBefore = Number(subUserRow[0]?.wallet_balance || 0);
      const subBalanceAfterCredit = subBalanceBefore + payment;
      
      await conn.execute('UPDATE users SET wallet_balance = ? WHERE id = ?', [subBalanceAfterCredit, sub.user_id]);
      await conn.execute(
        `INSERT INTO wallet_transactions (user_id, type, amount, balance_before, balance_after, description, reference_type, created_by)
         VALUES (?, 'credit', ?, ?, ?, ?, 'wallet_deposit', ?)`,
         [sub.user_id, payment, subBalanceBefore, subBalanceAfterCredit, `شحن المحفظة لتجديد الاشتراك بواسطة ${data.paidByName}`, data.paidBy]
      );

      // 2. Debit (payment)
      const subBalanceAfterDebit = subBalanceAfterCredit - payment;
      await conn.execute('UPDATE users SET wallet_balance = ? WHERE id = ?', [subBalanceAfterDebit, sub.user_id]);
      await conn.execute(
        `INSERT INTO wallet_transactions (user_id, type, amount, balance_before, balance_after, description, reference_type, created_by)
         VALUES (?, 'debit', ?, ?, ?, ?, 'bill_payment', ?)`,
        [sub.user_id, payment, subBalanceAfterCredit, subBalanceAfterDebit, `تجديد اشتراك الباقة: ${sub.plan_name || 'اشتراك'}`, data.paidBy]
      );
    }

    // Transfer paid amount to the Admin's wallet balance
    if (payment > 0 && data.payFrom !== 'debt') {
      const [adminRows] = await conn.execute<RowDataPacket[]>('SELECT id, wallet_balance FROM users WHERE role = ? LIMIT 1', ['admin']);
      if (adminRows.length > 0) {
        const adminId = adminRows[0].id;
        // Transfer only if payer is not admin itself, or if they paid in cash, or if paid from subscriber_wallet
        if (adminId !== data.paidBy || data.payFrom === 'cash' || data.payFrom === 'subscriber_wallet') {
          const adminBalanceBefore = Number(adminRows[0].wallet_balance || 0);
          const adminBalanceAfter = adminBalanceBefore + payment;
          await conn.execute('UPDATE users SET wallet_balance = wallet_balance + ? WHERE id = ?', [payment, adminId]);
          await conn.execute(
            `INSERT INTO wallet_transactions (user_id, type, amount, balance_before, balance_after, description, reference_type, created_by)
             VALUES (?, 'credit', ?, ?, ?, ?, 'revenue_transfer', ?)`,
            [adminId, payment, adminBalanceBefore, adminBalanceAfter, `إيرادات فواتير: دفع فاتورة ${sub.fullname} بواسطة ${data.paidByName} (${data.payFrom === 'subscriber_wallet' ? 'من محفظة المشترك' : 'رصيد'})`, data.paidBy]
          );
        }
      }
    }

    // Create bill record
    const [billResult] = await conn.execute<ResultSetHeader>(
      `INSERT INTO bills (subscriber_id, amount, amount_paid, status, due_date, paid_at, paid_by, paid_from, notes)
       VALUES (?, ?, ?, 'paid', DATE_ADD(CURDATE(), INTERVAL 30 DAY), NOW(), ?, ?, ?)`,
      [data.subscriber_id, payment, payment, data.paidBy, data.payFrom, data.notes || `دفع بواسطة ${data.paidByName}`]
    );
    const billId = billResult.insertId;

    // Subscriber renewal
    const newExpiry = getNextBillingDate(sub.expiry_date);
    await conn.execute(
      `UPDATE subscribers SET expiry_date = ?, status = 'active', remaining_debt = ? WHERE id = ?`,
      [newExpiry, newDebt, data.subscriber_id]
    );

    // Record in sales_log
    await conn.execute(
      `INSERT INTO sales_log (subscriber_id, bill_id, subscriber_name, subscriber_username, plan_name, plan_price, amount_paid, remaining_debt, renewal_date, paid_by, payment_method)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, CURDATE(), ?, ?)`,
      [data.subscriber_id, billId, sub.fullname, sub.username, sub.plan_name, price, payment, newDebt, data.paidBy, data.payFrom]
    );

    // Notify admin
    await conn.execute(
      `INSERT INTO notifications (user_id, type, title, message, link)
       VALUES ((SELECT id FROM users WHERE role = 'admin' LIMIT 1), 'payment', '✅ تم الدفع', ?, '/admin/bills')`,
      [`تم دفع فاتورة ${sub.fullname} (${sub.username}) بمبلغ ${payment} ل.س ${data.payFrom === 'wallet' ? 'من المحفظة' : data.payFrom === 'debt' ? 'بالدين (على الحساب)' : 'نقداً'} بواسطة ${data.paidByName}`]
    );

    // Notify subscriber
    if (sub.user_id) {
      await conn.execute(
        `INSERT INTO notifications (user_id, type, title, message, link)
         VALUES (?, 'payment_success', '✅ تم تجديد اشتراكك', ?, '/subscriber/billing')`,
        [sub.user_id, `تم استلام دفعة بقيمة ${payment} ل.س وتجديد باقتك بنجاح حتى تاريخ ${newExpiry}.`]
      );
    }

    await conn.commit();

    // Enable secret on MikroTik (outside transaction — non-fatal)
    const mikrotikOk = await activateMikroTik(sub.mikrotik_server_id, sub.username);

    return { success: true, bill_id: billId, remaining_debt: newDebt, mikrotik_activated: mikrotikOk };
  } catch (error) {
    try { await conn.rollback(); } catch {}
    return { success: false, error: 'خطأ في الخادم' };
  } finally {
    conn.release();
  }
}
