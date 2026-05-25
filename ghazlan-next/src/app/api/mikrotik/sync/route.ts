import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { query, execute } from '@/lib/db';
import { getPppSecrets } from '@/lib/mikrotik';
import { RowDataPacket } from 'mysql2';
const bcrypt = require('bcryptjs');

function getPriceForProfile(profile: string): number {
  const profileLower = String(profile || '').toLowerCase();
  if (profileLower.includes('2m') || profileLower.includes('2')) return 15000;
  if (profileLower.includes('4m') || profileLower.includes('4')) return 20000;
  if (profileLower.includes('6m') || profileLower.includes('6')) return 25000;
  if (profileLower.includes('8m') || profileLower.includes('8')) return 30000;
  if (profileLower.includes('16m') || profileLower.includes('16')) return 50000;
  if (profileLower.includes('24m') || profileLower.includes('24')) return 70000;
  return 30000;
}

export async function POST() {
  try {
    const user = await getSession();
    if (!user || user.role !== 'admin') {
      return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
    }

    // Fetch all active servers
    const servers = await query<Array<RowDataPacket>>(
      "SELECT * FROM mikrotik_servers WHERE is_active = 1"
    );

    // Fetch active plans for dynamic matching
    const plans = await query<Array<RowDataPacket>>(
      "SELECT id, name, price, mikrotik_profile FROM plans WHERE is_active = 1"
    );

    const getPlanForProfile = (profile: string) => {
      if (!profile) return null;
      const lower = String(profile).toLowerCase().trim();
      
      // Try exact match on profile or plan name
      let plan = plans.find(p => String(p.mikrotik_profile || '').toLowerCase().trim() === lower || String(p.name || '').toLowerCase().trim() === lower);
      if (plan) return plan;
      
      // Try partial match
      plan = plans.find(p => String(p.mikrotik_profile || '').toLowerCase().includes(lower) || lower.includes(String(p.mikrotik_profile || '').toLowerCase()));
      return plan || null;
    };

    let totalFound = 0;
    let totalImported = 0;
    let totalExistingSub = 0;
    let totalExistingUser = 0;
    let errors: string[] = [];

    // Collect all items to sync from all active servers
    const itemsToSync: Array<{
      username: string;
      password?: string;
      profile: string;
      comment: string;
      connectionType: 'pppoe' | 'hotspot';
      serverId: number;
      serverName: string;
    }> = [];

    for (const server of servers) {
      // 1. Fetch PPPoE secrets
      if (server.type === 'pppoe' || server.type === 'both') {
        try {
          const secrets = await getPppSecrets(server.id);
          if (Array.isArray(secrets)) {
            for (const s of secrets) {
              if (s.name !== undefined && s.name !== null) {
                itemsToSync.push({
                  username: String(s.name),
                  password: s.password !== undefined && s.password !== null ? String(s.password) : undefined,
                  profile: s.profile !== undefined && s.profile !== null ? String(s.profile) : '',
                  comment: s.comment !== undefined && s.comment !== null ? String(s.comment) : '',
                  connectionType: 'pppoe',
                  serverId: server.id,
                  serverName: server.name,
                });
              }
            }
          }
        } catch (err: any) {
          errors.push(`فشل جلب PPPoE من ${server.name}: ${err.message}`);
        }
      }

      // 2. Fetch Hotspot users
      if (server.type === 'hotspot' || server.type === 'both') {
        try {
          const { getHotspotUsers } = require('@/lib/mikrotik');
          const hotspotUsers = await getHotspotUsers(server.id);
          if (Array.isArray(hotspotUsers)) {
            for (const h of hotspotUsers) {
              if (h.name !== undefined && h.name !== null) {
                itemsToSync.push({
                  username: String(h.name),
                  password: h.password !== undefined && h.password !== null ? String(h.password) : undefined,
                  profile: h.profile !== undefined && h.profile !== null ? String(h.profile) : '',
                  comment: h.comment !== undefined && h.comment !== null ? String(h.comment) : '',
                  connectionType: 'hotspot',
                  serverId: server.id,
                  serverName: server.name,
                });
              }
            }
          }
        } catch (err: any) {
          errors.push(`فشل جلب الهوتسبوت من ${server.name}: ${err.message}`);
        }
      }
    }

    totalFound = itemsToSync.length;

    // Load existing database records for fast lookup
    const existingSubsRows = await query<Array<RowDataPacket>>('SELECT username, id, user_id FROM subscribers');
    const existingSubsMap = new Map<string, { id: number; user_id: number | null }>();
    for (const row of existingSubsRows) {
      if (row.username !== undefined && row.username !== null) {
        existingSubsMap.set(String(row.username).toLowerCase(), { id: row.id, user_id: row.user_id });
      }
    }

    const existingUsersRows = await query<Array<RowDataPacket>>('SELECT username, id FROM users');
    const existingUsersMap = new Map<string, number>();
    for (const row of existingUsersRows) {
      if (row.username !== undefined && row.username !== null) {
        existingUsersMap.set(String(row.username).toLowerCase(), row.id);
      }
    }

    const creations: typeof itemsToSync = [];
    const missingUserLinks: Array<{
      subscriberId: number;
      username: string;
      comment: string;
      password?: string;
    }> = [];

    for (const item of itemsToSync) {
      if (!item.username) continue;
      const usernameLower = String(item.username).toLowerCase();
      const existingSub = existingSubsMap.get(usernameLower);
      
      if (existingSub) {
        if (!existingSub.user_id) {
          missingUserLinks.push({
            subscriberId: existingSub.id,
            username: item.username,
            comment: item.comment,
            password: item.password,
          });
        } else {
          totalExistingSub++;
        }
        continue;
      }

      if (existingUsersMap.has(usernameLower)) {
        totalExistingUser++;
        continue;
      }

      creations.push(item);
    }

    const chunkSize = 20;
    const yieldToEventLoop = () => new Promise(resolve => setTimeout(resolve, 0));

    // Process chunked creations
    for (let i = 0; i < creations.length; i += chunkSize) {
      const chunk = creations.slice(i, i + chunkSize);
      await Promise.all(chunk.map(async (item) => {
        try {
          const password = String(item.password || item.username);
          const hashedPass = await bcrypt.hash(password, 5); // Low salt round for sync speed
          
          let fullname = item.comment || item.username;
          let nationalId = '';
          const match = item.comment.match(/^(.+?)\s*-\s*ID:\s*(\w+)$/);
          if (match) {
            fullname = match[1].trim();
            nationalId = match[2].trim();
          }

          // Insert into users table
          const userResult = await execute(
            'INSERT INTO users (username, password, full_name, role, phone) VALUES (?, ?, ?, "subscriber", "")',
            [item.username, hashedPass, fullname]
          );

          // Resolve dynamic plan price and ID
          const matchedPlan = getPlanForProfile(item.profile);
          const planId = matchedPlan ? matchedPlan.id : null;
          const planName = matchedPlan ? matchedPlan.name : item.profile;
          const price = matchedPlan ? Number(matchedPlan.price) : getPriceForProfile(item.profile);

          // Insert into subscribers table
          await execute(
            `INSERT INTO subscribers (username, password, fullname, national_id, plan_name, price, expiry_date, status, mikrotik_server_id, user_id, plan_id, connection_type)
             VALUES (?, ?, ?, ?, ?, ?, DATE_ADD(CURDATE(), INTERVAL 30 DAY), 'active', ?, ?, ?, ?)`,
            [item.username, password, fullname, nationalId || null, planName, price, item.serverId, userResult.insertId, planId, item.connectionType]
          );
          
          totalImported++;
        } catch (e: any) {
          errors.push(`${item.serverName}/${item.username}: ${e.message?.slice(0, 100) || 'خطأ'}`);
        }
      }));

      await yieldToEventLoop();
    }

    // Process missing user link insertions
    for (let i = 0; i < missingUserLinks.length; i += chunkSize) {
      const chunk = missingUserLinks.slice(i, i + chunkSize);
      await Promise.all(chunk.map(async (item) => {
        try {
          const password = String(item.password || item.username);
          const hashedPass = await bcrypt.hash(password, 5);
          
          let fullname = item.comment || item.username;
          const match = item.comment.match(/^(.+?)\s*-\s*ID:\s*(\w+)$/);
          if (match) {
            fullname = match[1].trim();
          }

          const userResult = await execute(
            'INSERT INTO users (username, password, full_name, role, phone) VALUES (?, ?, ?, "subscriber", "")',
            [item.username, hashedPass, fullname]
          );

          await execute('UPDATE subscribers SET user_id = ? WHERE id = ?', [userResult.insertId, item.subscriberId]);
          totalImported++;
        } catch (e: any) {
          errors.push(`ربط المستخدم لـ ${item.username}: ${e.message?.slice(0, 100) || 'خطأ'}`);
        }
      }));

      await yieldToEventLoop();
    }

    return NextResponse.json({
      success: true,
      message: `✅ تم العثور على ${totalFound} مشترك على سيرفرات المايكروتك. تم استيراد ${totalImported} مشترك جديد. الموجودون سابقاً في المشتركين: ${totalExistingSub}، في المستخدمين: ${totalExistingUser}` +
        (errors.length ? `\nأخطاء (${errors.length}): ${errors.slice(0, 10).join('; ')}` : ''),
      imported: totalImported,
      existing: totalExistingSub + totalExistingUser,
      totalFound,
      errors: errors.length ? errors : undefined,
    });
  } catch (error) {
    console.error('Sync error:', error);
    return NextResponse.json({ error: 'خطأ في الخادم' }, { status: 500 });
  }
}
