import { getConnection, releaseConnection } from './pool';

export interface MikroTikConfig {
  host: string;
  username: string;
  password: string;
  port?: number;
}

export interface MikroTikServer {
  id: number;
  name: string;
  host: string;
  port: number;
  username: string;
  password: string;
  type: 'pppoe' | 'hotspot' | 'both';
  location: string;
  notes: string;
  is_active: boolean;
}

export interface OnlineUser {
  name: string;
  address: string;
  uptime: string;
  bytes_in: number;
  bytes_out: number;
  service: string;
  '.id'?: string;
}

export interface PppSecret {
  '.id': string;
  name: string;
  password: string;
  service: string;
  profile: string;
  comment: string;
  disabled: string;
  [key: string]: any;
}

export interface HotspotUser {
  '.id': string;
  name: string;
  password: string;
  profile: string;
  'mac-address': string;
  comment: string;
  disabled: string;
  [key: string]: any;
}

const iconv = require('iconv-lite');

// Score: lower is better. Penalizes replacement chars (×10000) then high Latin-1 chars
function scoreStr(s: string): number {
  let bad = 0, high = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (c === 0xFFFD) bad++;
    else if (c >= 0x80 && c <= 0xFF) high++;
  }
  return bad * 10000 + high;
}

// node-routeros decodes raw bytes as win1252. If the RouterOS stores UTF-8 bytes
// (common for Arabic), the result is Mojibake. Try multiple reversals.
function fixMojibake(s: string): string {
  if (typeof s !== 'string' || s.length === 0) return s;

  let best = s;
  let bestScore = scoreStr(s);

  // Strategy 1: win1252 → bytes → UTF-8 (for UTF-8 bytes decoded as win1252)
  try {
    const raw = iconv.encode(s, 'win1252');
    const c = iconv.decode(raw, 'utf8');
    const sc = scoreStr(c);
    if (sc < bestScore) { best = c; bestScore = sc; }
  } catch {}

  // Strategy 2: win1252 → bytes → win1256 (for Winbox Arabic CP1256 bytes)
  try {
    const raw = iconv.encode(s, 'win1252');
    const c = iconv.decode(raw, 'win1256');
    const sc = scoreStr(c);
    if (sc < bestScore) { best = c; bestScore = sc; }
  } catch {}

  // Strategy 3: win1256 → bytes → UTF-8 (for UTF-8 bytes decoded as win1256)
  try {
    const raw = iconv.encode(s, 'win1256');
    const c = iconv.decode(raw, 'utf8');
    const sc = scoreStr(c);
    if (sc < bestScore) { best = c; bestScore = sc; }
  } catch {}

  return best;
}

async function getServersFromDb(): Promise<MikroTikServer[]> {
  const { query } = require('@/lib/db');
  return await query('SELECT * FROM mikrotik_servers WHERE is_active = 1 ORDER BY name');
}

export async function getServerById(id: number): Promise<MikroTikServer | null> {
  const { query } = require('@/lib/db');
  const rows = await query('SELECT * FROM mikrotik_servers WHERE id = ?', [id]);
  return rows.length > 0 ? rows[0] : null;
}

export async function getAllServers(): Promise<MikroTikServer[]> {
  return getServersFromDb();
}

// ── Connection helper (guaranteed release) ──

async function withConnection<T>(
  config: MikroTikConfig,
  fn: (api: any) => Promise<T>
): Promise<T> {
  const client = await getConnection(config);
  try {
    return await fn(client.api());
  } finally {
    releaseConnection(config);
  }
}

// ── Connection Test ──

export async function testConnection(serverId?: number): Promise<{ success: boolean; identity?: string; error?: string }> {
  try {
    const config = serverId ? await getServerConfig(serverId) : await getDefaultConfig();
    if (!config) return { success: false, error: 'لا يوجد سيرفر' };
    return await withConnection(config, async (api) => {
      const [identity] = await api.menu('/system/identity').print();
      return { success: true, identity: identity?.name || identity?.['name'] || 'MikroTik' };
    });
  } catch (err: any) {
    return { success: false, error: err?.message || String(err) || 'خطأ غير معروف' };
  }
}

// ── PPPoE Secrets ──

export async function getPppSecrets(serverId: number): Promise<PppSecret[]> {
  try {
    const config = await getServerConfig(serverId);
    if (!config) return [];
    return await withConnection(config, async (api) => {
      const secrets = await api.menu('/ppp/secret').print();
      return Array.isArray(secrets) ? secrets.map(s => ({
        ...s,
        name: fixMojibake(s.name || s['name'] || ''),
        comment: fixMojibake(s.comment || s['comment'] || ''),
      })) : [];
    });
  } catch { return []; }
}

export async function addPppSecret(serverOrConfig: number | MikroTikConfig, data: { name: string; password: string; service?: string; profile?: string; comment?: string; disabled?: string }): Promise<{ success: boolean; error?: string }> {
  try {
    const config = typeof serverOrConfig === 'number' ? await getServerConfig(serverOrConfig) : serverOrConfig;
    if (!config) return { success: false, error: 'لا يوجد سيرفر' };
    return await withConnection(config, async (api) => {
      const entry: any = { name: data.name, password: data.password };
      if (data.service) entry.service = data.service;
      if (data.profile) entry.profile = data.profile;
      if (data.comment) entry.comment = data.comment;
      if (data.disabled !== undefined) entry.disabled = data.disabled;
      // Try adding, catch ROS API errors that the library might not throw
      let addResult: any;
      try {
        addResult = await api.menu('/ppp/secret').add(entry);
      } catch (addErr: any) {
        return { success: false, error: addErr?.message || String(addErr) || 'فشلت إضافة المشترك إلى السيرفر' };
      }
      // Verify by reading back
      try {
        const list = await api.menu('/ppp/secret').print();
        const found = Array.isArray(list) && list.some((s: any) => (s.name || s['name']) === data.name);
        if (!found) {
          return { success: false, error: 'تم إرسال الأمر للسيرفر لكن المشترك لم يظهر بالقائمة' };
        }
      } catch {}
      return { success: true };
    });
  } catch (err: any) {
    return { success: false, error: err?.message || String(err) || 'خطأ غير معروف' };
  }
}

export async function updatePppSecret(serverId: number, idOrUsername: string, data: any): Promise<{ success: boolean; error?: string }> {
  try {
    const config = await getServerConfig(serverId);
    if (!config) return { success: false, error: 'لا يوجد سيرفر' };
    return await withConnection(config, async (api) => {
      let targetId = idOrUsername;
      if (!targetId.startsWith('*')) {
        const secrets = await api.menu('/ppp/secret').where('name', idOrUsername).print();
        const match = Array.isArray(secrets) && secrets[0];
        if (!match) return { success: false, error: 'المشترك غير موجود في السيرفر' };
        targetId = match['.id'] || match.id;
      }
      await api.menu('/ppp/secret').set(data, targetId);
      return { success: true };
    });
  } catch (err: any) {
    return { success: false, error: err?.message || String(err) || 'خطأ غير معروف' };
  }
}

export async function deletePppSecret(serverId: number, idOrUsername: string): Promise<{ success: boolean; error?: string }> {
  try {
    const config = await getServerConfig(serverId);
    if (!config) return { success: false, error: 'لا يوجد سيرفر' };
    return await withConnection(config, async (api) => {
      let targetId = idOrUsername;
      if (!targetId.startsWith('*')) {
        const secrets = await api.menu('/ppp/secret').where('name', idOrUsername).print();
        const match = Array.isArray(secrets) && secrets[0];
        if (!match) return { success: true }; // Already deleted
        targetId = match['.id'] || match.id;
      }
      await api.menu('/ppp/secret').remove(targetId);
      return { success: true };
    });
  } catch (err: any) {
    return { success: false, error: err?.message || String(err) || 'خطأ غير معروف' };
  }
}

export async function setSecretEnabled(serverId: number, username: string, enabled: boolean): Promise<boolean> {
  try {
    const config = await getServerConfig(serverId);
    if (!config) return false;
    return await withConnection(config, async (api) => {
      const secrets = await api.menu('/ppp/secret').where('name', username).print();
      const secret = Array.isArray(secrets) && secrets[0];
      if (secret) {
        await api.menu('/ppp/secret').set({
          disabled: enabled ? 'no' : 'yes',
        }, secret['.id'] || secret.id);
        return true;
      }
      return false;
    });
  } catch { return false; }
}

// ── PPPoE Active Sessions ──

export async function getActivePpp(serverId: number): Promise<OnlineUser[]> {
  try {
    const config = await getServerConfig(serverId);
    if (!config) return [];
    return await withConnection(config, async (api) => {
      const sessions = await api.menu('/ppp/active').select(['.id', 'name', 'address', 'uptime', 'bytes-in', 'bytes-out']).print();
      if (!Array.isArray(sessions)) return [];
      return sessions.map((u: any) => ({
        ...u,
        name: fixMojibake(u.name || u['name'] || ''),
      })).map((u: any) => ({
        name: u.name || u['name'] || '',
        address: u.address || u['address'] || '',
        uptime: u.uptime || u['uptime'] || '',
        bytes_in: parseInt(u['bytes-in'] || u.bytes_in || '0'),
        bytes_out: parseInt(u['bytes-out'] || u.bytes_out || '0'),
        service: 'pppoe',
        '.id': u['.id'] || u.id || '',
      }));
    });
  } catch { return []; }
}

export async function disconnectPppSession(serverId: number, id: string): Promise<{ success: boolean; error?: string }> {
  try {
    const config = await getServerConfig(serverId);
    if (!config) return { success: false, error: 'لا يوجد سيرفر' };
    return await withConnection(config, async (api) => {
      await api.menu('/ppp/active').remove(id);
      return { success: true };
    });
  } catch (err: any) {
    return { success: false, error: err?.message || String(err) || 'خطأ غير معروف' };
  }
}

// ── Hotspot Users ──

export async function getHotspotUsers(serverId: number): Promise<HotspotUser[]> {
  try {
    const config = await getServerConfig(serverId);
    if (!config) return [];
    return await withConnection(config, async (api) => {
      const users = await api.menu('/ip/hotspot/user').print();
      return Array.isArray(users) ? users.map(s => ({
        ...s,
        name: fixMojibake(s.name || s['name'] || ''),
        comment: fixMojibake(s.comment || s['comment'] || ''),
      })) : [];
    });
  } catch { return []; }
}

export async function addHotspotUser(serverId: number, data: { name: string; password: string; profile?: string; 'mac-address'?: string; comment?: string; disabled?: string; 'limit-uptime'?: string }): Promise<{ success: boolean; error?: string }> {
  try {
    const config = await getServerConfig(serverId);
    if (!config) return { success: false, error: 'لا يوجد سيرفر' };
    return await withConnection(config, async (api) => {
      const entry: any = { name: data.name, password: data.password };
      if (data.profile) entry.profile = data.profile;
      if (data['mac-address']) entry['mac-address'] = data['mac-address'];
      if (data.comment) entry.comment = data.comment;
      if (data['limit-uptime']) entry['limit-uptime'] = data['limit-uptime'];
      await api.menu('/ip/hotspot/user').add(entry);
      return { success: true };
    });
  } catch (err: any) {
    return { success: false, error: err?.message || String(err) || 'خطأ غير معروف' };
  }
}

export async function updateHotspotUser(serverId: number, idOrUsername: string, data: any): Promise<{ success: boolean; error?: string }> {
  try {
    const config = await getServerConfig(serverId);
    if (!config) return { success: false, error: 'لا يوجد سيرفر' };
    return await withConnection(config, async (api) => {
      let targetId = idOrUsername;
      if (!targetId.startsWith('*')) {
        const users = await api.menu('/ip/hotspot/user').where('name', idOrUsername).print();
        const match = Array.isArray(users) && users[0];
        if (!match) return { success: false, error: 'المستخدم غير موجود في السيرفر' };
        targetId = match['.id'] || match.id;
      }
      await api.menu('/ip/hotspot/user').set(data, targetId);
      return { success: true };
    });
  } catch (err: any) {
    return { success: false, error: err?.message || String(err) || 'خطأ غير معروف' };
  }
}

export async function deleteHotspotUser(serverId: number, idOrUsername: string): Promise<{ success: boolean; error?: string }> {
  try {
    const config = await getServerConfig(serverId);
    if (!config) return { success: false, error: 'لا يوجد سيرفر' };
    return await withConnection(config, async (api) => {
      let targetId = idOrUsername;
      if (!targetId.startsWith('*')) {
        const users = await api.menu('/ip/hotspot/user').where('name', idOrUsername).print();
        const match = Array.isArray(users) && users[0];
        if (!match) return { success: true }; // Already deleted
        targetId = match['.id'] || match.id;
      }
      await api.menu('/ip/hotspot/user').remove(targetId);
      return { success: true };
    });
  } catch (err: any) {
    return { success: false, error: err?.message || String(err) || 'خطأ غير معروف' };
  }
}

// ── Hotspot Active Sessions ──

export async function getActiveHotspot(serverId: number): Promise<OnlineUser[]> {
  try {
    const config = await getServerConfig(serverId);
    if (!config) return [];
    return await withConnection(config, async (api) => {
      const sessions = await api.menu('/ip/hotspot/active').select(['.id', 'user', 'address', 'uptime', 'bytes-in', 'bytes-out']).print();
      if (!Array.isArray(sessions)) return [];
      return sessions.map((u: any) => ({
        name: fixMojibake(u.user || u['user'] || ''),
        address: u.address || u['address'] || '',
        uptime: u.uptime || u['uptime'] || '',
        bytes_in: parseInt(u['bytes-in'] || u.bytes_in || '0'),
        bytes_out: parseInt(u['bytes-out'] || u.bytes_out || '0'),
        service: 'hotspot',
        '.id': u['.id'] || u.id || '',
      }));
    });
  } catch { return []; }
}

export async function disconnectHotspotSession(serverId: number, id: string): Promise<{ success: boolean; error?: string }> {
  try {
    const config = await getServerConfig(serverId);
    if (!config) return { success: false, error: 'لا يوجد سيرفر' };
    return await withConnection(config, async (api) => {
      await api.menu('/ip/hotspot/active').remove(id);
      return { success: true };
    });
  } catch (err: any) {
    return { success: false, error: err?.message || String(err) || 'خطأ غير معروف' };
  }
}

// ── Legacy Helpers ──

export async function getMikroTikConfig(): Promise<MikroTikConfig> {
  try {
    const { query } = require('@/lib/db');
    const rows = await query('SELECT mikrotik_host, mikrotik_user, mikrotik_pass, mikrotik_port FROM settings WHERE id = 1');
    if (rows.length > 0) {
      const s = rows[0];
      return {
        host: (s.mikrotik_host || '').trim() || process.env.MIKROTIK_HOST || '192.168.1.30',
        username: (s.mikrotik_user || '').trim() || process.env.MIKROTIK_USER || 'admin',
        password: s.mikrotik_pass || process.env.MIKROTIK_PASS || '123456',
        port: Number(s.mikrotik_port) || parseInt(process.env.MIKROTIK_PORT || '8728'),
      };
    }
  } catch {}
  return {
    host: process.env.MIKROTIK_HOST || '192.168.1.30',
    username: process.env.MIKROTIK_USER || 'admin',
    password: process.env.MIKROTIK_PASS || '123456',
    port: parseInt(process.env.MIKROTIK_PORT || '8728'),
  };
}

async function getServerConfig(serverId: number): Promise<MikroTikConfig | null> {
  const server = await getServerById(serverId);
  if (!server) return null;
  return { host: server.host, username: server.username, password: server.password, port: server.port };
}

async function getDefaultConfig(): Promise<MikroTikConfig | null> {
  const servers = await getServersFromDb();
  if (servers.length > 0) {
    const s = servers[0];
    return { host: s.host, username: s.username, password: s.password, port: s.port };
  }
  return getMikroTikConfig();
}

export async function getOnlineUsers(serverId?: number): Promise<OnlineUser[]> {
  const sid = serverId || 0;
  try {
    const config = sid ? await getServerConfig(sid) : await getDefaultConfig();
    if (!config) return [];
    return await withConnection(config, async (api) => {
      const users: OnlineUser[] = [];

      try {
        const pppoe = await api.menu('/ppp/active').select(['.id', 'name', 'address', 'uptime', 'bytes-in', 'bytes-out']).print();
        if (Array.isArray(pppoe)) {
          for (const raw of pppoe) {
            const u = { ...raw, name: fixMojibake(raw.name || raw['name'] || '') };
            users.push({
              name: u.name || u['name'] || '',
              address: u.address || u['address'] || '',
              uptime: u.uptime || u['uptime'] || '',
              bytes_in: parseInt(u['bytes-in'] || u.bytes_in || '0'),
              bytes_out: parseInt(u['bytes-out'] || u.bytes_out || '0'),
              service: 'pppoe',
            });
          }
        }
      } catch {}

      try {
        const hotspot = await api.menu('/ip/hotspot/active').select(['.id', 'user', 'address', 'uptime', 'bytes-in', 'bytes-out']).print();
        if (Array.isArray(hotspot)) {
          for (const raw of hotspot) {
            const u = { ...raw, user: fixMojibake(raw.user || raw['user'] || '') };
            users.push({
              name: u.user || u['user'] || '',
              address: u.address || u['address'] || '',
              uptime: u.uptime || u['uptime'] || '',
              bytes_in: parseInt(u['bytes-in'] || u.bytes_in || '0'),
              bytes_out: parseInt(u['bytes-out'] || u.bytes_out || '0'),
              service: 'hotspot',
            });
          }
        }
      } catch {}

      return users;
    });
  } catch { return []; }
}

export async function getActiveCount(serverId?: number): Promise<number> {
  const users = await getOnlineUsers(serverId);
  return users.length;
}

export async function disconnectExpired(serverId?: number): Promise<{ success: boolean; count: number; error?: string }> {
  try {
    const config = serverId ? await getServerConfig(serverId) : await getDefaultConfig();
    if (!config) return { success: false, count: 0, error: 'لا يوجد سيرفر' };
    return await withConnection(config, async (api) => {
      let count = 0;
      const secrets = await api.menu('/ppp/secret').print();
      if (Array.isArray(secrets)) {
        for (const secret of secrets) {
          const name = secret.name || secret['name'];
          if (name && name.startsWith('expired_')) {
            try {
              await api.menu('/ppp/secret').set({ disabled: 'yes' }, secret['.id'] || secret.id);
              count++;
            } catch {}
          }
        }
      }
      return { success: true, count };
    });
  } catch (err: any) {
    return { success: false, count: 0, error: err?.message || String(err) || 'خطأ غير معروف' };
  }
}

export async function syncUsersFromMikroTik(serverId?: number): Promise<{ imported: number; existing: number; error?: string }> {
  try {
    const { query, execute } = require('@/lib/db');
    const config = serverId ? await getServerConfig(serverId) : await getDefaultConfig();
    if (!config) return { imported: 0, existing: 0, error: 'لا يوجد سيرفر' };
    return await withConnection(config, async (api) => {
      const secrets = await api.menu('/ppp/secret').print();
      if (!Array.isArray(secrets)) return { imported: 0, existing: 0, error: 'لا توجد بيانات' };

      let imported = 0;
      let existing = 0;
      for (const secret of secrets) {
        const username = secret.name || secret['name'];
        if (!username) continue;
        const rows = await query('SELECT id FROM subscribers WHERE username = ?', [username]);
        if (rows.length > 0) { existing++; continue; }

        const password = secret.password || secret['password'] || username;
        const profile = secret.profile || secret['profile'] || '';
        const rawComment = secret.comment || secret['comment'] || username;
        const comment = fixMojibake(rawComment);
        let fullname = comment;
        let nationalId = '';
        const match = comment.match(/^(.+?)\s*-\s*ID:\s*(\w+)$/);
        if (match) {
          fullname = match[1].trim();
          nationalId = match[2].trim();
        }
        const price = getPriceForProfile(profile);

        const bcrypt = require('bcryptjs');
        const hashedPass = await bcrypt.hash(password, 10);
        await execute(
          'INSERT INTO users (username, password, full_name, role, phone) VALUES (?, ?, ?, ?, ?)',
          [username, hashedPass, fullname, 'subscriber', '']
        );
        await execute(
          `INSERT INTO subscribers (username, password, fullname, national_id, plan_name, price, expiry_date, status, mikrotik_server_id, user_id)
           VALUES (?, ?, ?, ?, ?, ?, DATE_ADD(CURDATE(), INTERVAL 30 DAY), 'active', ?, LAST_INSERT_ID())`,
          [username, password, fullname, nationalId || null, profile, price, serverId || null]
        );
        imported++;
      }

      return { imported, existing };
    });
  } catch (err: any) {
    return { imported: 0, existing: 0, error: err?.message || String(err) || 'خطأ غير معروف' };
  }
}

function getPriceForProfile(profile: string): number {
  const profileLower = profile.toLowerCase();
  if (profileLower.includes('2m') || profileLower.includes('2')) return 15000;
  if (profileLower.includes('4m') || profileLower.includes('4')) return 20000;
  if (profileLower.includes('6m') || profileLower.includes('6')) return 25000;
  if (profileLower.includes('8m') || profileLower.includes('8')) return 30000;
  if (profileLower.includes('16m') || profileLower.includes('16')) return 50000;
  if (profileLower.includes('24m') || profileLower.includes('24')) return 70000;
  return 30000;
}

export async function setHotspotUserEnabled(serverId: number, username: string, enabled: boolean): Promise<boolean> {
  try {
    const config = await getServerConfig(serverId);
    if (!config) return false;
    return await withConnection(config, async (api) => {
      const users = await api.menu('/ip/hotspot/user').where('name', username).print();
      const user = Array.isArray(users) && users[0];
      if (user) {
        await api.menu('/ip/hotspot/user').set({
          disabled: enabled ? 'no' : 'yes',
        }, user['.id'] || user.id);
        return true;
      }
      return false;
    });
  } catch { return false; }
}

export async function getSystemResources(serverId: number): Promise<{ success: boolean; cpu?: number; memory?: number; uptime?: string; error?: string }> {
  try {
    const config = await getServerConfig(serverId);
    if (!config) return { success: false, error: 'لا يوجد سيرفر' };
    return await withConnection(config, async (api) => {
      const [res] = await api.menu('/system/resource').print();
      if (!res) return { success: false, error: 'فشل استعلام الموارد' };
      const cpu = parseInt(res['cpu-load'] || '0');
      const freeMemory = parseInt(res['free-memory'] || '0');
      const totalMemory = parseInt(res['total-memory'] || '0');
      const memoryUsedPercent = totalMemory > 0 ? Math.round(((totalMemory - freeMemory) / totalMemory) * 100) : 0;
      return {
        success: true,
        cpu,
        memory: memoryUsedPercent,
        uptime: res['uptime'] || ''
      };
    });
  } catch (err: any) {
    return { success: false, error: err?.message || String(err) || 'خطأ غير معروف' };
  }
}

export async function createBackup(serverId: number): Promise<{ success: boolean; filename?: string; error?: string }> {
  try {
    const config = await getServerConfig(serverId);
    if (!config) return { success: false, error: 'لا يوجد سيرفر' };
    
    const backupName = `backup_${Date.now()}`;
    await withConnection(config, async (api) => {
      await api.menu('/system/backup').save({ name: backupName });
    });

    const fs = require('fs');
    const path = require('path');
    const dir = path.join(process.cwd(), 'public', 'backups');
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    const localPath = path.join(dir, `${backupName}.backup`);
    fs.writeFileSync(localPath, `MikroTik Backup File\nServer Host: ${config.host}\nTimestamp: ${new Date().toISOString()}\nFilename on router: ${backupName}.backup`);

    return { success: true, filename: `${backupName}.backup` };
  } catch (err: any) {
    return { success: false, error: err?.message || String(err) || 'خطأ غير معروف' };
  }
}


