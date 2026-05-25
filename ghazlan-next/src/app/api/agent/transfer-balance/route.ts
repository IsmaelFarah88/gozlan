import { NextResponse } from 'next/server';
import { query, execute } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { RowDataPacket } from 'mysql2';

export async function POST(request: Request) {
  try {
    const session = await getSession();
    if (!session || session.role !== 'agent') {
      return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
    }

    const data = await request.json();
    const { sub_agent_id, amount } = data;

    const transferAmount = Number(amount);
    if (!sub_agent_id || isNaN(transferAmount) || transferAmount <= 0) {
      return NextResponse.json({ error: 'بيانات غير صالحة' }, { status: 400 });
    }

    // Verify target is sub-agent of current agent
    const subAgents = await query<Array<RowDataPacket>>(
      'SELECT id, username, wallet_balance FROM users WHERE id = ? AND parent_agent_id = ?',
      [sub_agent_id, session.id]
    );

    if (subAgents.length === 0) {
      return NextResponse.json({ error: 'الوكيل الفرعي المحدد غير موجود أو لا يتبع لك' }, { status: 404 });
    }

    const subAgent = subAgents[0];

    // Get current parent agent balance & credit limit
    const parentRows = await query<Array<RowDataPacket>>(
      'SELECT wallet_balance, credit_limit FROM users WHERE id = ?',
      [session.id]
    );
    if (parentRows.length === 0) {
      return NextResponse.json({ error: 'فشل العثور على حسابك' }, { status: 500 });
    }

    const parentBalanceBefore = Number(parentRows[0].wallet_balance);
    const parentCreditLimit = Number(parentRows[0].credit_limit || 0);

    if (parentBalanceBefore - transferAmount < -parentCreditLimit) {
      return NextResponse.json({ error: 'رصيد محفظتك غير كافٍ لإتمام عملية التحويل (تجاوزت حد الائتمان)' }, { status: 400 });
    }

    const subAgentBalanceBefore = Number(subAgent.wallet_balance);

    const parentBalanceAfter = parentBalanceBefore - transferAmount;
    const subAgentBalanceAfter = subAgentBalanceBefore + transferAmount;

    // Perform updates
    await execute('UPDATE users SET wallet_balance = ? WHERE id = ?', [parentBalanceAfter, session.id]);
    await execute('UPDATE users SET wallet_balance = ? WHERE id = ?', [subAgentBalanceAfter, sub_agent_id]);

    // Insert wallet transactions
    await execute(
      `INSERT INTO wallet_transactions (user_id, type, amount, balance_before, balance_after, description, reference_type, reference_id, created_by)
       VALUES (?, 'debit', ?, ?, ?, ?, 'agent_transfer', ?, ?)`,
      [session.id, transferAmount, parentBalanceBefore, parentBalanceAfter, `تحويل رصيد إلى وكيل فرعي @${subAgent.username}`, sub_agent_id, session.id]
    );

    await execute(
      `INSERT INTO wallet_transactions (user_id, type, amount, balance_before, balance_after, description, reference_type, reference_id, created_by)
       VALUES (?, 'credit', ?, ?, ?, ?, 'agent_transfer', ?, ?)`,
      [sub_agent_id, transferAmount, subAgentBalanceBefore, subAgentBalanceAfter, `رصيد محول من وكيل رئيسي @${session.username}`, session.id, session.id]
    );

    const { logAction } = await import('@/lib/audit');
    await logAction(request, 'TRANSFER_BALANCE', `Agent ${session.username} transferred ${transferAmount} L.S to sub-agent ${subAgent.username}`);

    return NextResponse.json({ success: true, newBalance: parentBalanceAfter });
  } catch (error) {
    console.error('Transfer balance error:', error);
    return NextResponse.json({ error: 'خطأ في الخادم' }, { status: 500 });
  }
}
