import { NextResponse } from 'next/server';
import { query, execute } from '@/lib/db';
import { RowDataPacket } from 'mysql2';

export async function GET(request: Request) {
  try {
    // CRON_SECRET is verified by middleware, but double-check here for defense in depth
    const cronSecret = process.env.CRON_SECRET;
    if (!cronSecret) {
      return NextResponse.json({ error: 'Cron endpoints disabled' }, { status: 503 });
    }
    const headerSecret = request.headers.get('x-cron-secret');
    const urlSecret = new URL(request.url).searchParams.get('secret');
    if (headerSecret !== cronSecret && urlSecret !== cronSecret) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const expired = await query<Array<RowDataPacket>>(
      `SELECT s.id, s.username, s.fullname, s.phone, s.mikrotik_server_id, s.connection_type
       FROM subscribers s
       WHERE s.expiry_date <= CURDATE() AND s.status = 'active'`
    );

    // Get WhatsApp Settings
    const settingsRows = await query<Array<RowDataPacket>>('SELECT whatsapp_gateway_url, whatsapp_gateway_token FROM settings WHERE id = 1');
    const gatewayUrl = settingsRows[0]?.whatsapp_gateway_url;
    const gatewayToken = settingsRows[0]?.whatsapp_gateway_token;

    let dbUpdated = 0;
    let mikrotikDisabled = 0;
    let sessionsDisconnected = 0;
    let warningsSent = 0;

    // Send warnings for accounts expiring in exactly 2 days
    if (gatewayUrl && gatewayToken) {
      const warningSubs = await query<Array<RowDataPacket>>(
        `SELECT s.id, s.fullname, s.phone, s.expiry_date, s.plan_name 
         FROM subscribers s 
         WHERE s.expiry_date = DATE_ADD(CURDATE(), INTERVAL 2 DAY) AND s.status = 'active'`
      );
      for (const sub of warningSubs) {
        if (sub.phone) {
          const text = `عزيزي المشترك ${sub.fullname}، يرجى العلم أن اشتراكك بالباقة ${sub.plan_name} في شبكة غزلان نت سينتهي بعد يومين بتاريخ ${sub.expiry_date}. لتجنب انقطاع الخدمة يرجى التجديد.`;
          await sendWhatsAppMessage(gatewayUrl, gatewayToken, sub.phone, text);
          warningsSent++;
        }
      }
    }

    for (const sub of expired) {
      await execute("UPDATE subscribers SET status = 'expired' WHERE id = ?", [sub.id]);
      dbUpdated++;

      // Send WhatsApp expiration notification
      if (gatewayUrl && gatewayToken && sub.phone) {
        const text = `عزيزي المشترك ${sub.fullname}، لقد انتهت صلاحية اشتراكك اليوم. تم إيقاف الخدمة مؤقتاً لحين تجديد الاشتراك.`;
        await sendWhatsAppMessage(gatewayUrl, gatewayToken, sub.phone, text);
      }

      if (!sub.mikrotik_server_id) continue;

      try {
        const isHotspot = sub.connection_type === 'hotspot';
        const isPppoe = sub.connection_type === 'pppoe';
        const isUnknown = !isHotspot && !isPppoe;

        let disabledOnAny = false;
        let disconnectedOnAny = false;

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
      message: `تم فصل ${dbUpdated} مشترك، ${mikrotikDisabled} حساب معطل، ${sessionsDisconnected} جلسة مقطوعة، وإرسال ${warningsSent} تحذيراً`,
      db_updated: dbUpdated,
      mikrotik_disabled: mikrotikDisabled,
      sessions_disconnected: sessionsDisconnected,
      warnings_sent: warningsSent
    });
  } catch (error) {
    console.error('Cron disconnect error:', error);
    return NextResponse.json({ error: 'خطأ في الخادم' }, { status: 500 });
  }
}

async function sendWhatsAppMessage(url: string, token: string, to: string, text: string) {
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ to, message: text })
    });
    return response.ok;
  } catch (err) {
    console.error('Failed to send WhatsApp message via gateway:', err);
    return false;
  }
}
