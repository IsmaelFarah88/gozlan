import { NextResponse } from 'next/server';
import { query, execute } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { RowDataPacket } from 'mysql2';
import { sendPushNotification } from '@/lib/fcm';

export async function GET(request: Request) {
  try {
    const user = await getSession();
    if (!user) {
      return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const unreadOnly = searchParams.get('unread') === 'true';

    let sql = 'SELECT * FROM notifications WHERE user_id = ?';
    const params: any[] = [user.id];

    if (unreadOnly) {
      sql += ' AND is_read = FALSE';
    }

    sql += ' ORDER BY created_at DESC LIMIT 50';

    const rows = await query<Array<RowDataPacket>>(sql, params);
    return NextResponse.json({ notifications: rows });
  } catch (error) {
    console.error('Notifications error:', error);
    return NextResponse.json({ error: 'خطأ في الخادم' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const sessionUser = await getSession();
    if (!sessionUser) {
      return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
    }

    const data = await request.json();
    const { target, user_id, type, title, message, link } = data;

    const notificationType = type || 'info';

    // Group broadcasts are restricted to admins and employees
    if (['all', 'subscribers', 'agents'].includes(target) && !['admin', 'employee'].includes(sessionUser.role)) {
      return NextResponse.json({ error: 'غير مصرح للمستخدم العادي ببث الإشعارات' }, { status: 403 });
    }

    if (target === 'subscribers') {
      const usersList = await query<Array<RowDataPacket>>("SELECT id FROM users WHERE role = 'subscriber'");
      for (const u of usersList) {
        await execute(
          `INSERT INTO notifications (user_id, type, title, message, link) VALUES (?, ?, ?, ?, ?)`,
          [u.id, notificationType, title, message, link || null]
        );
        sendPushNotification(u.id, title, message, { type: notificationType, link: link || '' });
      }
    } else if (target === 'agents') {
      const usersList = await query<Array<RowDataPacket>>("SELECT id FROM users WHERE role = 'agent'");
      for (const u of usersList) {
        await execute(
          `INSERT INTO notifications (user_id, type, title, message, link) VALUES (?, ?, ?, ?, ?)`,
          [u.id, notificationType, title, message, link || null]
        );
        sendPushNotification(u.id, title, message, { type: notificationType, link: link || '' });
      }
    } else if (target === 'all') {
      const usersList = await query<Array<RowDataPacket>>("SELECT id FROM users WHERE role != 'admin'");
      for (const u of usersList) {
        await execute(
          `INSERT INTO notifications (user_id, type, title, message, link) VALUES (?, ?, ?, ?, ?)`,
          [u.id, notificationType, title, message, link || null]
        );
        sendPushNotification(u.id, title, message, { type: notificationType, link: link || '' });
      }
    } else {
      // Single specific user
      const targetUserId = user_id || sessionUser.id;
      await execute(
        `INSERT INTO notifications (user_id, type, title, message, link) VALUES (?, ?, ?, ?, ?)`,
        [targetUserId, notificationType, title, message, link || null]
      );
      sendPushNotification(targetUserId, title, message, { type: notificationType, link: link || '' });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Create notification error:', error);
    return NextResponse.json({ error: 'خطأ في الخادم' }, { status: 500 });
  }
}
