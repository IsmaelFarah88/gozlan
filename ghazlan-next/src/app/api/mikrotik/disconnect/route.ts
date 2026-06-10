import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { query, execute } from '@/lib/db';
import { RowDataPacket } from 'mysql2';

export async function POST(request: Request) {
  try {
    const user = await getSession();
    if (!user || (user.role !== 'admin' && user.role !== 'employee')) {
      return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
    }

    // Try parsing request body for individual user disconnect
    let payload: any = null;
    try {
      payload = await request.json();
    } catch (e) {
      // No JSON body, fallback to bulk expired disconnect
    }

    if (payload && payload.username && payload.server_id) {
      const { username, server_id, connection_type } = payload;
      const serverId = Number(server_id);
      
      const isHotspot = connection_type === 'hotspot';
      const isPppoe = connection_type === 'pppoe';
      const isUnknown = !isHotspot && !isPppoe;

      let disconnected = false;

      // 1. Try Hotspot
      if (isHotspot || isUnknown) {
        const { getActiveHotspot, disconnectHotspotSession } = require('@/lib/mikrotik');
        try {
          const sessions = await getActiveHotspot(serverId);
          for (const session of sessions) {
            if (session.name === username && session['.id']) {
              await disconnectHotspotSession(serverId, session['.id']);
              disconnected = true;
            }
          }
        } catch (e) {
          console.error('Error disconnecting hotspot session:', e);
        }
      }

      // 2. Try PPPoE
      if (isPppoe || isUnknown) {
        const { getActivePpp, disconnectPppSession } = require('@/lib/mikrotik');
        try {
          const sessions = await getActivePpp(serverId);
          for (const session of sessions) {
            if (session.name === username && session['.id']) {
              await disconnectPppSession(serverId, session['.id']);
              disconnected = true;
            }
          }
        } catch (e) {
          console.error('Error disconnecting ppp session:', e);
        }
      }

      return NextResponse.json({
        success: true,
        message: disconnected ? `تم فصل جلسة المستخدم ${username} بنجاح` : `المستخدم ${username} غير متصل حالياً`,
        disconnected
      });
    }

    // --- Bulk auto-disconnect of expired users ---
    const expired = await query<Array<RowDataPacket>>(
      "SELECT s.id, s.username, s.fullname, s.mikrotik_server_id, s.connection_type FROM subscribers s WHERE s.expiry_date <= CURDATE() AND s.status = 'active'"
    );

    let count = 0;
    let mikrotikDisabled = 0;
    let sessionsDisconnected = 0;

    for (const sub of expired) {
      await execute("UPDATE subscribers SET status = 'expired' WHERE id = ?", [sub.id]);
      count++;

      if (!sub.mikrotik_server_id) continue;

      try {
        const isHotspot = sub.connection_type === 'hotspot';
        const isPppoe = sub.connection_type === 'pppoe';
        const isUnknown = !isHotspot && !isPppoe;

        let disabledOnAny = false;
        let disconnectedOnAny = false;

        // Try Hotspot
        if (isHotspot || isUnknown) {
          const { setHotspotUserEnabled, disconnectHotspotSession, getActiveHotspot } = require('@/lib/mikrotik');
          try {
            const ok = await setHotspotUserEnabled(sub.mikrotik_server_id, sub.username, false);
            if (ok) disabledOnAny = true;

            const sessions = await getActiveHotspot(sub.mikrotik_server_id);
            for (const session of sessions) {
              if (session.name === sub.username && session['.id']) {
                await disconnectHotspotSession(sub.mikrotik_server_id, session['.id']);
                disconnectedOnAny = true;
              }
            }
          } catch {}
        }

        // Try PPPoE
        if (isPppoe || isUnknown) {
          const { setSecretEnabled, disconnectPppSession, getActivePpp } = require('@/lib/mikrotik');
          try {
            const ok = await setSecretEnabled(sub.mikrotik_server_id, sub.username, false);
            if (ok) disabledOnAny = true;

            const sessions = await getActivePpp(sub.mikrotik_server_id);
            for (const session of sessions) {
              if (session.name === sub.username && session['.id']) {
                await disconnectPppSession(sub.mikrotik_server_id, session['.id']);
                disconnectedOnAny = true;
              }
            }
          } catch {}
        }

        if (disabledOnAny) mikrotikDisabled++;
        if (disconnectedOnAny) sessionsDisconnected++;
      } catch {}
    }

    return NextResponse.json({
      success: true,
      message: `✅ تم فصل ${count} مشترك، إيقاف ${mikrotikDisabled} حساب، قطع ${sessionsDisconnected} جلسة`,
      count,
      mikrotik: mikrotikDisabled,
      sessions_disconnected: sessionsDisconnected,
    });
  } catch (error) {
    console.error('Disconnect error:', error);
    return NextResponse.json({ error: 'خطأ في الخادم' }, { status: 500 });
  }
}
