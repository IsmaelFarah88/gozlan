import { NextResponse } from 'next/server';
import { query, execute } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { RowDataPacket } from 'mysql2';

export async function GET(request: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const ticketId = searchParams.get('ticket_id');

    if (!ticketId) {
      return NextResponse.json({ error: 'معرف التذكرة مطلوب' }, { status: 400 });
    }

    // Verify ticket ownership for subscribers
    if (session.role === 'subscriber') {
      const tickets = await query<Array<RowDataPacket>>(
        'SELECT id FROM support_tickets WHERE id = ? AND subscriber_id = ?',
        [ticketId, session.id]
      );
      if (tickets.length === 0) {
        return NextResponse.json({ error: 'غير مصرح أو التذكرة غير موجودة' }, { status: 401 });
      }
    }

    const rows = await query<Array<RowDataPacket>>(
      `SELECT r.*, u.full_name as sender_name, u.role as sender_role 
       FROM ticket_replies r 
       JOIN users u ON r.sender_id = u.id 
       WHERE r.ticket_id = ? 
       ORDER BY r.created_at ASC`,
      [ticketId]
    );

    return NextResponse.json({ replies: rows });
  } catch (error) {
    console.error('Replies GET error:', error);
    return NextResponse.json({ error: 'خطأ في الخادم' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
    }

    const data = await request.json();
    const { ticket_id, message } = data;

    if (!ticket_id || !message || !message.trim()) {
      return NextResponse.json({ error: 'البيانات غير كاملة' }, { status: 400 });
    }

    // Verify ticket ownership for subscribers
    if (session.role === 'subscriber') {
      const tickets = await query<Array<RowDataPacket>>(
        'SELECT id FROM support_tickets WHERE id = ? AND subscriber_id = ?',
        [ticket_id, session.id]
      );
      if (tickets.length === 0) {
        return NextResponse.json({ error: 'غير مصرح أو التذكرة غير موجودة' }, { status: 401 });
      }
    }

    await execute(
      'INSERT INTO ticket_replies (ticket_id, sender_id, message) VALUES (?, ?, ?)',
      [ticket_id, session.id, message]
    );

    // Update ticket status: if subscriber replied, set to 'open', otherwise 'in_progress'
    const newStatus = session.role === 'subscriber' ? 'open' : 'in_progress';
    await execute(
      'UPDATE support_tickets SET status = ? WHERE id = ?',
      [newStatus, ticket_id]
    );

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Replies POST error:', error);
    return NextResponse.json({ error: 'خطأ في الخادم' }, { status: 500 });
  }
}
