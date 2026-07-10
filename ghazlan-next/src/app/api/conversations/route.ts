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
    const id = searchParams.get('id');

    if (id) {
      const rows = await query<Array<RowDataPacket>>(
        `SELECT * FROM conversations WHERE id = ?`, [id]
      );
      if (rows.length === 0) {
        return NextResponse.json({ error: 'المحادثة غير موجودة' }, { status: 404 });
      }

      const participants = await query<Array<RowDataPacket>>(
        `SELECT u.id, u.username, u.full_name, u.role FROM conversation_participants cp
         JOIN users u ON cp.user_id = u.id
         WHERE cp.conversation_id = ?`, [id]
      );

      return NextResponse.json({ conversation: { ...rows[0], participants } });
    }

    const rows = await query<Array<RowDataPacket>>(
      `SELECT c.*,
        (SELECT message FROM messages WHERE conversation_id = c.id ORDER BY created_at DESC LIMIT 1) as last_message,
        (SELECT created_at FROM messages WHERE conversation_id = c.id ORDER BY created_at DESC LIMIT 1) as last_message_at,
        (SELECT COUNT(*) FROM messages WHERE conversation_id = c.id AND sender_id != ? AND is_read = FALSE) as unread_count
       FROM conversations c
       WHERE c.id IN (
         SELECT conversation_id FROM conversation_participants WHERE user_id = ?
       )
       ORDER BY last_message_at DESC`,
      [user.id, user.id]
    );

    let conversations = rows;
    if (conversations.length === 0 && ['subscriber', 'agent'].includes(user.role)) {
      // Find admin to add as support participant
      const admins = await query<Array<RowDataPacket>>(
        `SELECT id FROM users WHERE role = 'admin' ORDER BY id ASC LIMIT 1`
      );
      const adminId = admins.length > 0 ? admins[0].id : 1;

      // Create a support conversation
      const title = `الدعم الفني - ${user.full_name}`;
      const result = await execute('INSERT INTO conversations (title) VALUES (?)', [title]);
      const conversationId = result.insertId;

      // Add participants
      await execute('INSERT INTO conversation_participants (conversation_id, user_id) VALUES (?, ?)', [conversationId, user.id]);
      if (user.id !== adminId) {
        await execute('INSERT IGNORE INTO conversation_participants (conversation_id, user_id) VALUES (?, ?)', [conversationId, adminId]);
      }

      // Query again
      conversations = await query<Array<RowDataPacket>>(
        `SELECT c.*,
          (SELECT message FROM messages WHERE conversation_id = c.id ORDER BY created_at DESC LIMIT 1) as last_message,
          (SELECT created_at FROM messages WHERE conversation_id = c.id ORDER BY created_at DESC LIMIT 1) as last_message_at,
          (SELECT COUNT(*) FROM messages WHERE conversation_id = c.id AND sender_id != ? AND is_read = FALSE) as unread_count
         FROM conversations c
         WHERE c.id IN (
           SELECT conversation_id FROM conversation_participants WHERE user_id = ?
         )
         ORDER BY last_message_at DESC`,
        [user.id, user.id]
      );
    }

    return NextResponse.json({ conversations });
  } catch (error) {
    console.error('Conversations error:', error);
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
    const { title, participant_ids } = data;

    const result = await execute('INSERT INTO conversations (title) VALUES (?)', [title || '']);
    const conversationId = result.insertId;

    await execute('INSERT INTO conversation_participants (conversation_id, user_id) VALUES (?, ?)', [conversationId, user.id]);

    if (participant_ids && Array.isArray(participant_ids)) {
      for (const pid of participant_ids) {
        if (pid !== user.id) {
          await execute('INSERT IGNORE INTO conversation_participants (conversation_id, user_id) VALUES (?, ?)', [conversationId, pid]);
        }
      }
    }

    return NextResponse.json({ success: true, id: conversationId });
  } catch (error) {
    console.error('Create conversation error:', error);
    return NextResponse.json({ error: 'خطأ في الخادم' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const user = await getSession();
    if (!user) {
      return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'معرف المحادثة مطلوب' }, { status: 400 });
    }

    // Verify user is participant in this conversation
    const isParticipant = await query<Array<RowDataPacket>>(
      'SELECT 1 FROM conversation_participants WHERE conversation_id = ? AND user_id = ?',
      [id, user.id]
    );

    if (isParticipant.length === 0 && user.role !== 'admin') {
      return NextResponse.json({ error: 'غير مصرح بحذف هذه المحادثة' }, { status: 403 });
    }

    // Delete messages, participants, and conversation record
    await execute('DELETE FROM messages WHERE conversation_id = ?', [id]);
    await execute('DELETE FROM conversation_participants WHERE conversation_id = ?', [id]);
    await execute('DELETE FROM conversations WHERE id = ?', [id]);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Delete conversation error:', error);
    return NextResponse.json({ error: 'خطأ في الخادم' }, { status: 500 });
  }
}
