import { NextResponse } from 'next/server';
import { query, execute } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { RowDataPacket } from 'mysql2';

export async function GET() {
  try {
    const user = await getSession();
    if (!user || user.role !== 'subscriber') {
      return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
    }

    const rows = await query<Array<RowDataPacket>>(
      `SELECT s.*, u.wallet_balance 
       FROM subscribers s
       JOIN users u ON s.user_id = u.id
       WHERE s.username = ? LIMIT 1`,
      [user.username]
    );

    if (rows.length === 0) {
      return NextResponse.json({ error: 'المشترك غير موجود' }, { status: 404 });
    }

    const subscriber = rows[0];

    // Dynamic auto-expiration check
    const now = new Date();
    const expiryDateStr = subscriber.expiry_date;
    let isExpired = false;

    if (expiryDateStr) {
      // Expiry date is retrieved from mysql as Date or String (YYYY-MM-DD)
      const cleanDate = typeof expiryDateStr === 'string' && expiryDateStr.includes('T') 
        ? expiryDateStr.split('T')[0] 
        : (expiryDateStr instanceof Date ? expiryDateStr.toISOString().split('T')[0] : String(expiryDateStr));
      const [ey, em, ed] = cleanDate.split('-').map(Number);
      
      if (!isNaN(ey) && !isNaN(em) && !isNaN(ed)) {
        // Expiration is at the end of the day (23:59:59.999 local time)
        const expiryDate = new Date(ey, em - 1, ed, 23, 59, 59, 999);
        isExpired = expiryDate.getTime() <= now.getTime();
      }
    }

    if (subscriber.status === 'active' && isExpired) {
      subscriber.status = 'expired';
      await execute("UPDATE subscribers SET status = 'expired' WHERE id = ?", [subscriber.id]);
      
      if (subscriber.mikrotik_server_id) {
        try {
          if (subscriber.connection_type === 'hotspot') {
            const { setHotspotUserEnabled, disconnectHotspotSession, getActiveHotspot } = require('@/lib/mikrotik');
            await setHotspotUserEnabled(subscriber.mikrotik_server_id, subscriber.username, false);
            const sessions = await getActiveHotspot(subscriber.mikrotik_server_id);
            const match = sessions.find((s: any) => s.name === subscriber.username && s['.id']);
            if (match) {
              await disconnectHotspotSession(subscriber.mikrotik_server_id, match['.id']);
            }
          } else {
            const { setSecretEnabled, disconnectPppSession, getActivePpp } = require('@/lib/mikrotik');
            await setSecretEnabled(subscriber.mikrotik_server_id, subscriber.username, false);
            const sessions = await getActivePpp(subscriber.mikrotik_server_id);
            const match = sessions.find((s: any) => s.name === subscriber.username && s['.id']);
            if (match) {
              await disconnectPppSession(subscriber.mikrotik_server_id, match['.id']);
            }
          }
        } catch (err) {
          console.error('Auto-expiration sync error:', err);
        }
      }
    }

    // Format dates to YYYY-MM-DD
    if (subscriber.expiry_date) {
      const date = new Date(subscriber.expiry_date);
      if (!isNaN(date.getTime())) {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        subscriber.expiry_date = `${year}-${month}-${day}`;
      }
    }
    if (subscriber.birth_date) {
      const date = new Date(subscriber.birth_date);
      if (!isNaN(date.getTime())) {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        subscriber.birth_date = `${year}-${month}-${day}`;
      }
    }

    const bills = await query<Array<RowDataPacket>>(
      'SELECT * FROM bills WHERE subscriber_id = ? ORDER BY created_at DESC LIMIT 50',
      [subscriber.id]
    );

    return NextResponse.json({ subscriber, bills });
  } catch (error) {
    console.error('Subscriber me error:', error);
    return NextResponse.json({ error: 'خطأ في الخادم' }, { status: 500 });
  }
}
