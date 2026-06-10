import { NextResponse } from 'next/server';
import { query, execute } from '@/lib/db';
import { getSession, hashPassword } from '@/lib/auth';
import { RowDataPacket } from 'mysql2';
import { addPppSecret } from '@/lib/mikrotik';

export async function GET(request: Request) {
  try {
    try {
      await execute("ALTER TABLE subscribers ADD COLUMN is_run_net TINYINT(1) DEFAULT 0");
    } catch (_) {}
    try {
      await execute("ALTER TABLE subscribers ADD COLUMN national_id_front VARCHAR(500) DEFAULT NULL");
    } catch (_) {}
    try {
      await execute("ALTER TABLE subscribers ADD COLUMN national_id_back VARCHAR(500) DEFAULT NULL");
    } catch (_) {}

    const user = await getSession();
    if (!user || !['admin', 'employee', 'agent'].includes(user.role)) {
      return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search');
    const status = searchParams.get('status');
    const id = searchParams.get('id');
    const isRunNet = searchParams.get('is_run_net');
    const serverId = searchParams.get('server_id');

    let sql = 'SELECT s.*, u.wallet_balance, ms.name AS server_name, p.full_name AS agent_name FROM subscribers s LEFT JOIN users u ON s.user_id = u.id LEFT JOIN users p ON u.parent_agent_id = p.id LEFT JOIN mikrotik_servers ms ON s.mikrotik_server_id = ms.id';
    const conditions: string[] = [];
    const params: any[] = [];

    if (id) {
      conditions.push('s.id = ?');
      params.push(id);
    } else {
      if (search) {
        conditions.push('(s.fullname LIKE ? OR s.username LIKE ? OR s.phone LIKE ? OR s.national_id LIKE ?)');
        params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`);
      }
      if (isRunNet !== null && isRunNet !== '') {
        conditions.push('s.is_run_net = ?');
        params.push(isRunNet === '1' ? 1 : 0);
      }
      if (serverId !== null && serverId !== '') {
        conditions.push('s.mikrotik_server_id = ?');
        params.push(serverId);
      }
    }

    if (status) {
      conditions.push('s.status = ?');
      params.push(status);
    }

    if (conditions.length > 0) {
      sql += ' WHERE ' + conditions.join(' AND ');
    }

    sql += ' ORDER BY s.id DESC';

    const rows = await query<Array<RowDataPacket>>(sql, params);
    const formattedRows = rows.map(row => {
      if (row.expiry_date) {
        const date = new Date(row.expiry_date);
        if (!isNaN(date.getTime())) {
          const year = date.getFullYear();
          const month = String(date.getMonth() + 1).padStart(2, '0');
          const day = String(date.getDate()).padStart(2, '0');
          row.expiry_date = `${year}-${month}-${day}`;
        }
      }
      if (row.birth_date) {
        const date = new Date(row.birth_date);
        if (!isNaN(date.getTime())) {
          const year = date.getFullYear();
          const month = String(date.getMonth() + 1).padStart(2, '0');
          const day = String(date.getDate()).padStart(2, '0');
          row.birth_date = `${year}-${month}-${day}`;
        }
      }
      return row;
    });
    return NextResponse.json({ subscribers: formattedRows });
  } catch (error) {
    console.error('Subscribers error:', error);
    return NextResponse.json({ error: 'خطأ في الخادم' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const admin = await getSession();
    if (!admin || !['admin', 'employee'].includes(admin.role)) {
      return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
    }

    const data = await request.json();
    const connectionType = data.connection_type || 'pppoe';
    const isHotspot = connectionType === 'hotspot';
    const isRunNet = data.is_run_net ? 1 : 0;

    // 1. Verify in users table as well to prevent username duplicates
    const existingUser = await query<Array<RowDataPacket>>(
      'SELECT id FROM users WHERE username = ?',
      [data.username]
    );
    if (existingUser.length > 0) {
      return NextResponse.json({ error: 'اسم المستخدم موجود مسبقاً' }, { status: 400 });
    }

    // Get dynamic plan profile if plan_id is provided
    let profile = data.plan_name || 'default';
    let planPrice = data.price;
    let planName = data.plan_name;

    if (data.plan_id) {
      const planRows = await query<Array<RowDataPacket>>(
        'SELECT name, price, mikrotik_profile FROM plans WHERE id = ?',
        [data.plan_id]
      );
      if (planRows.length > 0) {
        profile = planRows[0].mikrotik_profile;
        planName = planRows[0].name;
        planPrice = planPrice || Number(planRows[0].price);
      }
    }

    const commentFormat = data.national_id ? `${data.fullname} - ID:${data.national_id}` : (data.fullname || data.username);

    // Sync to MikroTik servers first (only if not Run Net)
    const syncResults: any[] = [];
    let mikro_server_id = null;

    if (!isRunNet) {
      // Determine target server(s)
      const servers: any[] = await query('SELECT * FROM mikrotik_servers WHERE is_active = 1');
      let targets = servers.filter((s: any) => {
        if (isHotspot) return s.type === 'both' || s.type === 'hotspot';
        return s.type === 'both' || s.type === 'pppoe';
      });
      if (data.server_id) targets = targets.filter((s: any) => s.id === Number(data.server_id));
      mikro_server_id = targets.length > 0 ? targets[0].id : null;

      if (targets.length === 0) {
        return NextResponse.json({ error: 'لا يوجد سيرفر نشط ومتاح لنوع الاتصال المختار' }, { status: 400 });
      }

      let anySuccess = false;
      let firstError = '';

      if (isHotspot) {
        const { addHotspotUser } = require('@/lib/mikrotik');
        for (const server of targets) {
          try {
            const sr = await addHotspotUser(server.id, {
              name: data.username,
              password: data.password,
              profile,
              comment: commentFormat,
              disabled: (data.status || 'active') === 'active' ? 'no' : 'yes',
            });
            syncResults.push({ server_id: server.id, server_name: server.name, success: sr.success, error: sr.error });
            if (sr.success) {
              anySuccess = true;
            } else {
              firstError = sr.error || 'فشلت الإضافة على الهوتسبوت';
            }
          } catch (err: any) {
            syncResults.push({ server_id: server.id, server_name: server.name, success: false, error: err.message });
            firstError = err.message;
          }
        }
      } else {
        const { addPppSecret } = require('@/lib/mikrotik');
        for (const server of targets) {
          try {
            const sr = await addPppSecret({
              host: server.host, port: server.port, username: server.username, password: server.password,
            }, {
              name: data.username, password: data.password, profile,
              comment: commentFormat, service: 'pppoe',
              disabled: (data.status || 'active') === 'active' ? 'no' : 'yes',
            });
            syncResults.push({ server_id: server.id, server_name: server.name, success: sr.success, error: sr.error });
            if (sr.success) {
              anySuccess = true;
            } else {
              firstError = sr.error || 'فشلت الإضافة على PPPoE';
            }
          } catch (err: any) {
            syncResults.push({ server_id: server.id, server_name: server.name, success: false, error: err.message });
            firstError = err.message;
          }
        }
      }

      if (!anySuccess) {
        return NextResponse.json({ error: `فشلت إضافة الحساب إلى سيرفر المايكروتك: ${firstError}` }, { status: 500 });
      }
    }

    // Hash password and insert into users table
    const hashedPass = await hashPassword(data.password);
    const userResult = await execute(
      'INSERT INTO users (username, password, full_name, role, phone) VALUES (?, ?, ?, ?, ?)',
      [data.username, hashedPass, data.fullname, 'subscriber', data.phone || '']
    );
    const userId = userResult.insertId;

    // Insert into subscribers with user_id and is_run_net
    const result = await execute(
      `INSERT INTO subscribers (username, password, fullname, phone, national_id, birth_date, expiry_date, plan_name, price, status, notes, mikrotik_server_id, plan_id, connection_type, user_id, is_run_net, national_id_front, national_id_back)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [data.username, data.password, data.fullname, data.phone, data.national_id, data.birth_date || null, data.expiry_date, planName, planPrice, data.status || 'active', data.notes || '', mikro_server_id, data.plan_id || null, connectionType, userId, isRunNet, data.national_id_front || null, data.national_id_back || null]
    );
    const subscriberId = result.insertId;

    return NextResponse.json({ success: true, id: subscriberId, sync: syncResults });
  } catch (error) {
    console.error('Create subscriber error:', error);
    return NextResponse.json({ error: 'خطأ في الخادم' }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const admin = await getSession();
    if (!admin || !['admin', 'employee'].includes(admin.role)) {
      return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
    }

    const data = await request.json();
    const { id, ...fields } = data;

    // Convert empty values to NULL for foreign keys and dates
    if (fields.plan_id === '' || fields.plan_id === 'null' || fields.plan_id === null) {
      fields.plan_id = null;
      fields.plan_name = '';
    } else if (fields.plan_id !== undefined) {
      const planRows = await query<Array<RowDataPacket>>(
        'SELECT name, price FROM plans WHERE id = ?',
        [fields.plan_id]
      );
      if (planRows.length > 0) {
        fields.plan_name = planRows[0].name;
        // Only update price if it wasn't manually changed
        if (fields.price === undefined) {
          fields.price = Number(planRows[0].price);
        }
      }
    }

    if (fields.mikrotik_server_id === '' || fields.mikrotik_server_id === 'null' || fields.mikrotik_server_id === null) {
      fields.mikrotik_server_id = null;
    }

    if (fields.birth_date === '' || fields.birth_date === null) {
      fields.birth_date = null;
    }

    const sets: string[] = [];
    const params: any[] = [];

    const allowed = ['fullname', 'phone', 'national_id', 'birth_date', 'expiry_date', 'plan_name', 'price', 'status', 'password', 'notes', 'mikrotik_server_id', 'plan_id', 'connection_type', 'is_run_net', 'national_id_front', 'national_id_back'];
    for (const key of allowed) {
      if (fields[key] !== undefined) {
        sets.push(`${key} = ?`);
        params.push(fields[key] === '' ? null : fields[key]);
      }
    }

    if (sets.length === 0) {
      return NextResponse.json({ error: 'لا توجد بيانات للتحديث' }, { status: 400 });
    }

    // Get current subscriber before update
    const before = await query<Array<RowDataPacket>>('SELECT * FROM subscribers WHERE id = ?', [id]);
    if (before.length === 0) {
      return NextResponse.json({ error: 'المشترك غير موجود' }, { status: 404 });
    }
    const cur = before[0];

    params.push(id);
    await execute(`UPDATE subscribers SET ${sets.join(', ')} WHERE id = ?`, params);

    // Update matching user in users table if user_id exists
    if (cur.user_id) {
      const userUpdates: string[] = [];
      const userParams: any[] = [];

      if (fields.fullname !== undefined) {
        userUpdates.push('full_name = ?');
        userParams.push(fields.fullname);
      }
      if (fields.phone !== undefined) {
        userUpdates.push('phone = ?');
        userParams.push(fields.phone);
      }
      if (fields.password !== undefined) {
        const hashedPass = await hashPassword(fields.password);
        userUpdates.push('password = ?');
        userParams.push(hashedPass);
      }

      if (userUpdates.length > 0) {
        userParams.push(cur.user_id);
        await execute(
          `UPDATE users SET ${userUpdates.join(', ')} WHERE id = ?`,
          userParams
        );
      }
    }

    // Sync relevant changes to MikroTik
    const syncResults: any[] = [];
    if (cur.is_run_net === 1) {
      return NextResponse.json({ success: true, sync: [] });
    }
    const oldServerId = cur.mikrotik_server_id;
    const newServerId = fields.mikrotik_server_id !== undefined ? (fields.mikrotik_server_id === null || fields.mikrotik_server_id === 'null' ? null : Number(fields.mikrotik_server_id)) : cur.mikrotik_server_id;
    const oldConnectionType = cur.connection_type;
    const newConnectionType = fields.connection_type !== undefined ? fields.connection_type : cur.connection_type;

    const serverChanged = oldServerId && newServerId && Number(oldServerId) !== Number(newServerId);
    const connectionTypeChanged = oldConnectionType !== newConnectionType;

    const finalFullname = fields.fullname !== undefined ? fields.fullname : cur.fullname;
    const finalNationalId = fields.national_id !== undefined ? fields.national_id : cur.national_id;
    const commentFormat = finalNationalId ? `${finalFullname} - ID:${finalNationalId}` : finalFullname;

    let profile = fields.plan_name || cur.plan_name;
    if (fields.plan_id) {
      const planRows = await query<Array<RowDataPacket>>('SELECT mikrotik_profile FROM plans WHERE id = ?', [fields.plan_id]);
      if (planRows.length > 0) {
        profile = planRows[0].mikrotik_profile;
      }
    }

    if (newServerId && (serverChanged || connectionTypeChanged)) {
      // 1. Handle migration: delete from old server/connection
      if (oldServerId) {
        try {
          if (oldConnectionType === 'hotspot') {
            const { deleteHotspotUser } = require('@/lib/mikrotik');
            await deleteHotspotUser(oldServerId, cur.username);
          } else {
            const { deletePppSecret } = require('@/lib/mikrotik');
            await deletePppSecret(oldServerId, cur.username);
          }
          syncResults.push({ action: 'حذف الحساب من السيرفر السابق', success: true });
        } catch (err: any) {
          syncResults.push({ action: 'حذف الحساب من السيرفر السابق', success: false, error: err.message });
        }
      }

      // 2. Handle migration: create in new server/connection
      try {
        if (newConnectionType === 'hotspot') {
          const { addHotspotUser } = require('@/lib/mikrotik');
          const res = await addHotspotUser(newServerId, {
            name: cur.username,
            password: fields.password || cur.password,
            profile,
            comment: commentFormat,
            disabled: (fields.status || cur.status) === 'active' ? 'no' : 'yes',
          });
          syncResults.push({ action: 'إنشاء حساب هوتسبوت على السيرفر الجديد', success: res.success, error: res.error });
        } else {
          const { addPppSecret } = require('@/lib/mikrotik');
          const res = await addPppSecret(newServerId, {
            name: cur.username,
            password: fields.password || cur.password,
            profile,
            comment: commentFormat,
            service: 'pppoe',
            disabled: (fields.status || cur.status) === 'active' ? 'no' : 'yes',
          });
          syncResults.push({ action: 'إنشاء حساب pppoe على السيرفر الجديد', success: res.success, error: res.error });
        }
      } catch (err: any) {
        syncResults.push({ action: 'إنشاء حساب على السيرفر الجديد', success: false, error: err.message });
      }
    } else if (newServerId) {
      // Standard update (no migration)
      if (newConnectionType === 'hotspot') {
        const { updateHotspotUser, setHotspotUserEnabled } = require('@/lib/mikrotik');
        
        // If plan, password, fullname or national_id changed → update profile/pass/comment
        if (fields.plan_id || fields.plan_name || fields.password || fields.fullname !== undefined || fields.national_id !== undefined) {
          const updateFields: any = {};
          if (fields.password) updateFields.password = fields.password;
          if (profile) updateFields.profile = profile;
          updateFields.comment = commentFormat;
          
          const res = await updateHotspotUser(newServerId, cur.username, updateFields);
          syncResults.push({ action: 'تحديث هوتسبوت', success: res.success, error: res.error });
        }

        // If status changed → enable/disable
        if (fields.status === 'expired' || fields.status === 'active') {
          const enabled = fields.status === 'active';
          const ok = await setHotspotUserEnabled(newServerId, cur.username, enabled);
          syncResults.push({ action: enabled ? 'تفعيل هوتسبوت' : 'إيقاف هوتسبوت', success: ok });
        }
      } else {
        const { updatePppSecret, setSecretEnabled } = require('@/lib/mikrotik');
        
        // If plan, password, fullname or national_id changed → update profile/comment
        if (fields.plan_id || fields.plan_name || fields.password || fields.fullname !== undefined || fields.national_id !== undefined) {
          const updateFields: any = {};
          if (fields.password) updateFields.password = fields.password;
          if (profile) updateFields.profile = profile;
          updateFields.comment = commentFormat;

          const res = await updatePppSecret(newServerId, cur.username, updateFields);
          syncResults.push({ action: 'تحديث pppoe', success: res.success, error: res.error });
        }

        // If status changed → enable/disable
        if (fields.status === 'expired' || fields.status === 'active') {
          const enabled = fields.status === 'active';
          const ok = await setSecretEnabled(newServerId, cur.username, enabled);
          syncResults.push({ action: enabled ? 'تفعيل pppoe' : 'إيقاف pppoe', success: ok });
        }
      }
    }

    return NextResponse.json({ success: true, sync: syncResults });
  } catch (error) {
    console.error('Update subscriber error:', error);
    return NextResponse.json({ error: 'خطأ في الخادم' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const admin = await getSession();
    if (!admin || !['admin', 'employee'].includes(admin.role)) {
      return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ error: 'معرف المشترك مطلوب' }, { status: 400 });
    }

    // Get subscriber info for deletion
    const sub = await query<Array<RowDataPacket>>(
      'SELECT username, connection_type, mikrotik_server_id, user_id, is_run_net FROM subscribers WHERE id = ?',
      [id]
    );
    const syncResults: any[] = [];

    if (sub.length > 0) {
      const s = sub[0];
      if (s.is_run_net !== 1 && s.mikrotik_server_id) {
        try {
          if (s.connection_type === 'hotspot') {
            const { deleteHotspotUser } = require('@/lib/mikrotik');
            const res = await deleteHotspotUser(s.mikrotik_server_id, s.username);
            syncResults.push({ action: 'حذف من المايكروتك (هوتسبوت)', success: res.success, error: res.error });
          } else {
            const { deletePppSecret } = require('@/lib/mikrotik');
            const res = await deletePppSecret(s.mikrotik_server_id, s.username);
            syncResults.push({ action: 'حذف من المايكروتك', success: res.success, error: res.error });
          }
        } catch (err: any) {
          syncResults.push({ action: 'حذف من المايكروتك', success: false, error: err.message });
        }
      }

      await execute('DELETE FROM subscribers WHERE id = ?', [id]);
      if (s.user_id) {
        await execute('DELETE FROM users WHERE id = ?', [s.user_id]);
      }
    }
    return NextResponse.json({ success: true, sync: syncResults });
  } catch (error) {
    console.error('Delete subscriber error:', error);
    return NextResponse.json({ error: 'خطأ في الخادم' }, { status: 500 });
  }
}
