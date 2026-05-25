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

    const { searchParams } = new URL(request.url);
    const conversation_id = searchParams.get('conversation_id');

    if (!conversation_id) {
      return NextResponse.json({ error: 'معرف المحادثة مطلوب' }, { status: 400 });
    }

    const rows = await query<Array<RowDataPacket>>(
      `SELECT m.*, u.full_name as sender_name, u.role as sender_role
       FROM messages m
       JOIN users u ON m.sender_id = u.id
       WHERE m.conversation_id = ?
       ORDER BY m.created_at ASC`,
      [conversation_id]
    );

    await execute(
      'UPDATE messages SET is_read = TRUE WHERE conversation_id = ? AND sender_id != ? AND is_read = FALSE',
      [conversation_id, user.id]
    );

    return NextResponse.json({ messages: rows });
  } catch (error) {
    console.error('Messages error:', error);
    return NextResponse.json({ error: 'خطأ في الخادم' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const user = await getSession();
    if (!user) {
      return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
    }

    const data = await request.json();
    const { conversation_id, message, file_url } = data;

    if (!conversation_id || (!message && !file_url)) {
      return NextResponse.json({ error: 'بيانات الرسالة ناقصة' }, { status: 400 });
    }

    const result = await execute(
      'INSERT INTO messages (conversation_id, sender_id, message, file_url) VALUES (?, ?, ?, ?)',
      [conversation_id, user.id, message || '', file_url || null]
    );

    // Get conversation title and other participants (with their role)
    const conv = await query<Array<RowDataPacket>>(
      'SELECT title FROM conversations WHERE id = ?', [conversation_id]
    );
    const participants = await query<Array<RowDataPacket>>(
      `SELECT cp.user_id, u.role
       FROM conversation_participants cp
       JOIN users u ON cp.user_id = u.id
       WHERE cp.conversation_id = ? AND cp.user_id != ?`,
      [conversation_id, user.id]
    );

    const rolePaths: Record<string, string> = {
      admin: '/admin/chat',
      employee: '/employee/chat',
      agent: '/agent/chat',
      subscriber: '/subscriber/chat',
    };

    const convTitle = conv[0]?.title || 'الدردشة';
    for (const p of participants) {
      const path = rolePaths[p.role] || '/admin/chat';
      await execute(
        `INSERT INTO notifications (user_id, type, title, message, link)
         VALUES (?, 'message', ?, ?, ?)`,
        [p.user_id, `رسالة جديدة: ${convTitle}`, message.slice(0, 200), `${path}?conv=${conversation_id}`]
      );
    }

    return NextResponse.json({ success: true, id: result.insertId });
  } catch (error) {
    console.error('Send message error:', error);
    return NextResponse.json({ error: 'خطأ في الخادم' }, { status: 500 });
  }
}
