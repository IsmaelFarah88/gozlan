import { NextResponse } from 'next/server';
import { query, execute } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { RowDataPacket } from 'mysql2';

export async function POST() {
  try {
    const session = await getSession();
    if (!session || session.role !== 'subscriber') {
      return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
    }

    // Get subscriber and user wallet balance
    const subRows = await query<Array<RowDataPacket>>(
      `SELECT s.*, u.id as user_tbl_id, u.wallet_balance 
       FROM subscribers s
       JOIN users u ON s.user_id = u.id
       WHERE s.username = ? LIMIT 1`,
      [session.username]
    );

    if (subRows.length === 0) {
      return NextResponse.json({ error: 'المشترك غير موجود أو غير مرتبط بمستخدم' }, { status: 404 });
    }

    const sub = subRows[0];
    
    // Resolve dynamic price from plans table or fallback to subscriber.price
    let renewalPrice = sub.price;
    if (sub.plan_id) {
      const planRows = await query<Array<RowDataPacket>>(
        'SELECT price FROM plans WHERE id = ?',
        [sub.plan_id]
      );
      if (planRows.length > 0) {
        renewalPrice = Number(planRows[0].price);
      }
    }

    if (Number(sub.wallet_balance) < renewalPrice) {
      return NextResponse.json({ error: 'رصيد المحفظة غير كافٍ لإتمام التجديد' }, { status: 400 });
    }

    // Calculate new expiry date
    const today = new Date();
    const currentExpiry = sub.expiry_date ? new Date(sub.expiry_date) : new Date(0);
    let newExpiry: Date;

    if (currentExpiry > today) {
      // Extend current future expiry by 30 days
      newExpiry = new Date(currentExpiry.getTime() + 30 * 24 * 60 * 60 * 1000);
    } else {
      // Start 30 days from today
      newExpiry = new Date(today.getTime() + 30 * 24 * 60 * 60 * 1000);
    }

    const newExpiryStr = newExpiry.toISOString().split('T')[0];
    const balanceBefore = Number(sub.wallet_balance);
    const balanceAfter = balanceBefore - renewalPrice;

    // Execute updates (deduct balance, update subscriber, insert transaction & bill)
    await execute(
      'UPDATE users SET wallet_balance = wallet_balance - ? WHERE id = ?',
      [renewalPrice, sub.user_tbl_id]
    );

    await execute(
      "UPDATE subscribers SET expiry_date = ?, status = 'active', price = ? WHERE id = ?",
      [newExpiryStr, renewalPrice, sub.id]
    );

    const transactionResult = await execute(
      `INSERT INTO wallet_transactions (user_id, type, amount, balance_before, balance_after, description, reference_type, reference_id, created_by)
       VALUES (?, 'debit', ?, ?, ?, ?, 'subscriber_renewal', ?, ?)`,
      [sub.user_tbl_id, renewalPrice, balanceBefore, balanceAfter, `تجديد ذاتي للباقة: ${sub.plan_name || 'اشتراك'}`, sub.id, sub.user_tbl_id]
    );

    await execute(
      `INSERT INTO bills (subscriber_id, amount, amount_paid, status, due_date, paid_at, paid_by, paid_from, notes)
       VALUES (?, ?, ?, 'paid', ?, NOW(), ?, 'wallet', 'تجديد ذاتي من المحفظة')`,
      [sub.id, renewalPrice, renewalPrice, newExpiryStr, sub.user_tbl_id]
    );

    // Transfer paid amount to the Admin's wallet balance
    const adminRows = await query<Array<RowDataPacket>>('SELECT id, wallet_balance FROM users WHERE role = ? LIMIT 1', ['admin']);
    if (adminRows.length > 0) {
      const adminId = adminRows[0].id;
      const adminBalanceBefore = Number(adminRows[0].wallet_balance || 0);
      const adminBalanceAfter = adminBalanceBefore + renewalPrice;
      
      await execute('UPDATE users SET wallet_balance = wallet_balance + ? WHERE id = ?', [renewalPrice, adminId]);
      await execute(
        `INSERT INTO wallet_transactions (user_id, type, amount, balance_before, balance_after, description, reference_type, created_by)
         VALUES (?, 'credit', ?, ?, ?, ?, 'revenue_transfer', ?)`,
        [adminId, renewalPrice, adminBalanceBefore, adminBalanceAfter, `إيرادات تجديد ذاتي للمشترك: ${sub.fullname} (@${sub.username})`, sub.user_tbl_id]
      );
    }

    // Sync activation to MikroTik
    const syncResults: any[] = [];
    if (sub.mikrotik_server_id) {
      try {
        if (sub.connection_type === 'hotspot') {
          const { setHotspotUserEnabled, getActiveHotspot, disconnectHotspotSession } = require('@/lib/mikrotik');
          
          // Enable user
          const ok = await setHotspotUserEnabled(sub.mikrotik_server_id, sub.username, true);
          syncResults.push({ action: 'تفعيل هوتسبوت', success: ok });

          // Disconnect active session if any to force re-auth and apply speed limits
          const sessions = await getActiveHotspot(sub.mikrotik_server_id);
          const match = sessions.find((s: any) => s.name === sub.username && s['.id']);
          if (match) {
            await disconnectHotspotSession(sub.mikrotik_server_id, match['.id']);
            syncResults.push({ action: 'قطع جلسة هوتسبوت', success: true });
          }
        } else {
          const { setSecretEnabled, getActivePpp, disconnectPppSession } = require('@/lib/mikrotik');
          
          // Enable secret
          const ok = await setSecretEnabled(sub.mikrotik_server_id, sub.username, true);
          syncResults.push({ action: 'تفعيل pppoe', success: ok });

          // Disconnect active session
          const sessions = await getActivePpp(sub.mikrotik_server_id);
          const match = sessions.find((s: any) => s.name === sub.username && s['.id']);
          if (match) {
            await disconnectPppSession(sub.mikrotik_server_id, match['.id']);
            syncResults.push({ action: 'قطع جلسة pppoe', success: true });
          }
        }
      } catch (err: any) {
        console.error('MikroTik sync error during renewal:', err);
        syncResults.push({ action: 'مزامنة راوتر', success: false, error: err.message });
      }
    }

    return NextResponse.json({
      success: true,
      message: `تم تجديد الاشتراك بنجاح حتى تاريخ ${newExpiryStr}`,
      new_expiry_date: newExpiryStr,
      new_balance: balanceAfter,
      sync: syncResults
    });

  } catch (error) {
    console.error('Self-renewal error:', error);
    return NextResponse.json({ error: 'خطأ في الخادم' }, { status: 500 });
  }
}
