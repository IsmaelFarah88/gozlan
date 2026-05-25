import { NextResponse } from 'next/server';
import { query, execute } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { RowDataPacket } from 'mysql2';

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getSession();
    if (!user) {
      return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
    }

    const { id } = await params;
    const data = await request.json();

    if (data.title !== undefined) {
      await execute('UPDATE conversations SET title = ? WHERE id = ?', [data.title, id]);
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Update conversation error:', error);
    return NextResponse.json({ error: 'خطأ في الخادم' }, { status: 500 });
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getSession();
    if (!user) {
      return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
    }

    const { id } = await params;

    // Remove user from conversation participants
    await execute(
      'DELETE FROM conversation_participants WHERE conversation_id = ? AND user_id = ?',
      [id, user.id]
    );

    // If no participants left, delete the entire conversation and its messages
    const remaining = await query<Array<RowDataPacket>>(
      'SELECT COUNT(*) as count FROM conversation_participants WHERE conversation_id = ?',
      [id]
    );

    if (remaining[0].count === 0) {
      await execute('DELETE FROM messages WHERE conversation_id = ?', [id]);
      await execute('DELETE FROM conversations WHERE id = ?', [id]);
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Delete conversation error:', error);
    return NextResponse.json({ error: 'خطأ في الخادم' }, { status: 500 });
  }
}
