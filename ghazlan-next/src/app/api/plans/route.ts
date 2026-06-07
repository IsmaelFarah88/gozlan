import { NextResponse } from 'next/server';
import { query, execute } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { RowDataPacket } from 'mysql2';

// GET /api/plans - Get all active plans
export async function GET(request: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (id) {
      const rows = await query<Array<RowDataPacket>>(
        'SELECT * FROM plans WHERE id = ?',
        [id]
      );
      if (rows.length === 0) {
        return NextResponse.json({ error: 'الباقة غير موجودة' }, { status: 404 });
      }
      return NextResponse.json({ plan: rows[0] });
    }

    const rows = await query<Array<RowDataPacket>>(
      'SELECT * FROM plans ORDER BY price ASC'
    );
    return NextResponse.json({ plans: rows });
  } catch (error) {
    console.error('Get plans error:', error);
    return NextResponse.json({ error: 'خطأ في الخادم' }, { status: 500 });
  }
}

// POST /api/plans - Create a new plan (Admin only)
export async function POST(request: Request) {
  try {
    const session = await getSession();
    if (!session || session.role !== 'admin') {
      return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
    }

    const data = await request.json();
    const { name, price, speed_limit, mikrotik_profile } = data;

    if (!name || !price || !mikrotik_profile) {
      return NextResponse.json({ error: 'بيانات الباقة ناقصة' }, { status: 400 });
    }

    const result = await execute(
      `INSERT INTO plans (name, price, speed_limit, mikrotik_profile, is_active)
       VALUES (?, ?, ?, ?, 1)`,
      [name, price, speed_limit || null, mikrotik_profile]
    );

    return NextResponse.json({ success: true, plan_id: result.insertId });
  } catch (error: any) {
    console.error('Create plan error:', error);
    if (error.code === 'ER_DUP_ENTRY') {
      return NextResponse.json({ error: 'اسم الباقة موجود بالفعل' }, { status: 400 });
    }
    return NextResponse.json({ error: 'خطأ في الخادم' }, { status: 500 });
  }
}

// PUT /api/plans - Update a plan (Admin only)
export async function PUT(request: Request) {
  try {
    const session = await getSession();
    if (!session || session.role !== 'admin') {
      return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
    }

    const data = await request.json();
    const { id, name, price, speed_limit, mikrotik_profile, is_active } = data;

    if (!id || !name || !price || !mikrotik_profile) {
      return NextResponse.json({ error: 'بيانات الباقة ناقصة' }, { status: 400 });
    }

    await execute(
      `UPDATE plans 
       SET name = ?, price = ?, speed_limit = ?, mikrotik_profile = ?, is_active = ?
       WHERE id = ?`,
      [name, price, speed_limit || null, mikrotik_profile, is_active ? 1 : 0, id]
    );

    // 1. Fetch affected subscribers (non-run net) to sync profiles on MikroTik
    const affectedSubs = await query<Array<RowDataPacket>>(
      'SELECT username, connection_type, mikrotik_server_id, fullname, national_id FROM subscribers WHERE plan_id = ? AND (is_run_net IS NULL OR is_run_net = 0)',
      [id]
    );

    // 2. Propagate plan name and price to all subscriber records in the database
    await execute(
      `UPDATE subscribers 
       SET plan_name = ?, price = ?
       WHERE plan_id = ?`,
      [name, price, id]
    );

    // 3. Sync profile update to MikroTik routers
    for (const sub of affectedSubs) {
      if (sub.mikrotik_server_id) {
        try {
          const finalFullname = sub.fullname;
          const finalNationalId = sub.national_id;
          const commentFormat = finalNationalId ? `${finalFullname} - ID:${finalNationalId}` : finalFullname;

          if (sub.connection_type === 'hotspot') {
            const { updateHotspotUser } = require('@/lib/mikrotik');
            await updateHotspotUser(sub.mikrotik_server_id, sub.username, {
              profile: mikrotik_profile,
              comment: commentFormat
            });
          } else {
            const { updatePppSecret } = require('@/lib/mikrotik');
            await updatePppSecret(sub.mikrotik_server_id, sub.username, {
              profile: mikrotik_profile,
              comment: commentFormat
            });
          }
        } catch (mktErr) {
          console.error(`Failed to update MikroTik profile for subscriber ${sub.username}:`, mktErr);
        }
      }
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Update plan error:', error);
    if (error.code === 'ER_DUP_ENTRY') {
      return NextResponse.json({ error: 'اسم الباقة موجود بالفعل' }, { status: 400 });
    }
    return NextResponse.json({ error: 'خطأ في الخادم' }, { status: 500 });
  }
}

// DELETE /api/plans - Delete a plan (Admin only)
export async function DELETE(request: Request) {
  try {
    const session = await getSession();
    if (!session || session.role !== 'admin') {
      return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'معرف الباقة مطلوب' }, { status: 400 });
    }

    // Check if any subscribers are currently using this plan
    const subs = await query<Array<RowDataPacket>>(
      'SELECT id FROM subscribers WHERE plan_id = ? LIMIT 1',
      [id]
    );
    if (subs.length > 0) {
      return NextResponse.json({ error: 'لا يمكن حذف الباقة لأنها مستخدمة من قبل مشتركين حاليين' }, { status: 400 });
    }

    await execute('DELETE FROM plans WHERE id = ?', [id]);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Delete plan error:', error);
    return NextResponse.json({ error: 'خطأ في الخادم' }, { status: 500 });
  }
}
