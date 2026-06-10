import { NextResponse } from 'next/server';
import { query, execute } from '@/lib/db';
import { RowDataPacket } from 'mysql2';
import { getActivePpp, getActiveHotspot } from '@/lib/mikrotik';

export async function GET(request: Request) {
  try {
    // CRON_SECRET verification (defense in depth)
    const cronSecret = process.env.CRON_SECRET;
    if (!cronSecret) {
      return NextResponse.json({ error: 'Cron endpoints disabled' }, { status: 503 });
    }
    const headerSecret = request.headers.get('x-cron-secret');
    const urlSecret = new URL(request.url).searchParams.get('secret');
    if (headerSecret !== cronSecret && urlSecret !== cronSecret) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get active servers
    const servers = await query<RowDataPacket[]>(
      'SELECT id, name FROM mikrotik_servers WHERE is_active = 1'
    );

    const onlineUsernames = new Set<string>();
    interface SessionData {
      sessionId: string;
      bytesIn: number;
      bytesOut: number;
    }
    const onlineSessionsMap = new Map<string, SessionData>();

    let polledPppCount = 0;
    let polledHsCount = 0;

    for (const server of servers) {
      try {
        const pppSessions = await getActivePpp(server.id);
        const hsSessions = await getActiveHotspot(server.id);

        for (const sess of pppSessions) {
          if (sess.name) {
            onlineUsernames.add(sess.name);
            onlineSessionsMap.set(sess.name, {
              sessionId: sess['.id'] || '',
              bytesIn: sess.bytes_in || 0,
              bytesOut: sess.bytes_out || 0
            });
            polledPppCount++;
          }
        }

        for (const sess of hsSessions) {
          if (sess.name) {
            onlineUsernames.add(sess.name);
            onlineSessionsMap.set(sess.name, {
              sessionId: sess['.id'] || '',
              bytesIn: sess.bytes_in || 0,
              bytesOut: sess.bytes_out || 0
            });
            polledHsCount++;
          }
        }
      } catch (serverErr) {
        console.error(`Error polling MikroTik server ${server.name} (ID: ${server.id}):`, serverErr);
      }
    }

    let updatedCount = 0;

    // Process online users and accumulate traffic
    for (const username of onlineUsernames) {
      const session = onlineSessionsMap.get(username)!;

      const subs = await query<RowDataPacket[]>(
        'SELECT id, total_bytes_in, total_bytes_out, last_bytes_in, last_bytes_out, active_session_id FROM subscribers WHERE username = ?',
        [username]
      );
      if (subs.length === 0) continue;

      const sub = subs[0];
      let newTotalIn = BigInt(sub.total_bytes_in || 0);
      let newTotalOut = BigInt(sub.total_bytes_out || 0);
      const currentBytesIn = BigInt(session.bytesIn);
      const currentBytesOut = BigInt(session.bytesOut);

      if (sub.active_session_id === session.sessionId) {
        // Same session, compute delta since last poll
        const lastBytesIn = BigInt(sub.last_bytes_in || 0);
        const lastBytesOut = BigInt(sub.last_bytes_out || 0);

        const deltaIn = currentBytesIn - lastBytesIn;
        const deltaOut = currentBytesOut - lastBytesOut;

        // Ensure delta is positive (counters didn't reset)
        if (deltaIn >= BigInt(0) && deltaOut >= BigInt(0)) {
          newTotalIn += deltaIn;
          newTotalOut += deltaOut;
        } else {
          // Counter reset (e.g. router rebooted)
          newTotalIn += currentBytesIn;
          newTotalOut += currentBytesOut;
        }
      } else {
        // New session (or active_session_id was null/different)
        newTotalIn += currentBytesIn;
        newTotalOut += currentBytesOut;
      }

      await execute(
        `UPDATE subscribers 
         SET total_bytes_in = ?, total_bytes_out = ?, last_bytes_in = ?, last_bytes_out = ?, active_session_id = ? 
         WHERE id = ?`,
        [
          newTotalIn.toString(),
          newTotalOut.toString(),
          currentBytesIn.toString(),
          currentBytesOut.toString(),
          session.sessionId,
          sub.id
        ]
      );
      updatedCount++;
    }

    // Reset statistics for offline users (to capture correct session starting bytes next time they connect)
    let offlineCount = 0;
    if (onlineUsernames.size > 0) {
      const placeholders = Array.from(onlineUsernames).map(() => '?').join(',');
      const result = await execute(
        `UPDATE subscribers 
         SET active_session_id = NULL, last_bytes_in = 0, last_bytes_out = 0 
         WHERE username NOT IN (${placeholders}) AND (active_session_id IS NOT NULL OR last_bytes_in > 0 OR last_bytes_out > 0)`,
        Array.from(onlineUsernames)
      );
      offlineCount = result.affectedRows;
    } else {
      const result = await execute(
        `UPDATE subscribers 
         SET active_session_id = NULL, last_bytes_in = 0, last_bytes_out = 0 
         WHERE active_session_id IS NOT NULL OR last_bytes_in > 0 OR last_bytes_out > 0`
      );
      offlineCount = result.affectedRows;
    }

    return NextResponse.json({
      success: true,
      message: `Successfully tracked usage for ${updatedCount} online subscribers. Reset ${offlineCount} offline sessions.`,
      polled_ppp_sessions: polledPppCount,
      polled_hotspot_sessions: polledHsCount,
      updated_subscribers: updatedCount,
      reset_offline_sessions: offlineCount
    });
  } catch (error: any) {
    console.error('Cron track-usage error:', error);
    return NextResponse.json(
      { error: 'Internal Server Error', details: error?.message || String(error) },
      { status: 500 }
    );
  }
}
