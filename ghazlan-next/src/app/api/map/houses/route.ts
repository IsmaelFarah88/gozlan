import { NextResponse } from 'next/server';
import { query, execute } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { RowDataPacket } from 'mysql2';

// GET /api/map/houses - Get all houses with subscriber and connection info
export async function GET() {
  try {
    const session = await getSession();
    if (!session || (session.role !== 'admin' && session.role !== 'employee')) {
      return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
    }

    const rows = await query<Array<RowDataPacket>>(`
      SELECT 
        h.*,
        s.fullname AS subscriber_fullname,
        s.username AS subscriber_username,
        s.status AS subscriber_status,
        s.expiry_date AS subscriber_expiry_date,
        s.plan_name AS subscriber_plan_name,
        s.remaining_debt AS subscriber_remaining_debt,
        t.name AS tower_name
      FROM map_houses h
      LEFT JOIN subscribers s ON h.subscriber_id = s.id
      LEFT JOIN map_towers t ON h.tower_id = t.id
      ORDER BY h.name ASC
    `);

    return NextResponse.json({ houses: rows });
  } catch (error) {
    console.error('Get houses error:', error);
    return NextResponse.json({ error: 'خطأ في الخادم' }, { status: 500 });
  }
}

// POST /api/map/houses - Create a new house node
export async function POST(request: Request) {
  try {
    const session = await getSession();
    if (!session || (session.role !== 'admin' && session.role !== 'employee')) {
      return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
    }

    const data = await request.json();
    const { name, lat, lng, subscriber_id, tower_id, dish_model, signal_dbm, status, notes } = data;

    if (!name || lat === undefined || lng === undefined) {
      return NextResponse.json({ error: 'الاسم والإحداثيات مطلوبة' }, { status: 400 });
    }

    const result = await execute(
      `INSERT INTO map_houses (name, lat, lng, subscriber_id, tower_id, dish_model, signal_dbm, status, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        name,
        lat,
        lng,
        subscriber_id || null,
        tower_id || null,
        dish_model || null,
        signal_dbm !== undefined && signal_dbm !== null ? parseInt(signal_dbm) : null,
        status || 'active',
        notes || ''
      ]
    );

    return NextResponse.json({ success: true, house_id: result.insertId });
  } catch (error) {
    console.error('Create house error:', error);
    return NextResponse.json({ error: 'خطأ في الخادم' }, { status: 500 });
  }
}

// PUT /api/map/houses - Update an existing house node
export async function PUT(request: Request) {
  try {
    const session = await getSession();
    if (!session || (session.role !== 'admin' && session.role !== 'employee')) {
      return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
    }

    const data = await request.json();
    const { id, name, lat, lng, subscriber_id, tower_id, dish_model, signal_dbm, status, notes } = data;

    if (!id || !name || lat === undefined || lng === undefined) {
      return NextResponse.json({ error: 'البيانات غير كاملة' }, { status: 400 });
    }

    await execute(
      `UPDATE map_houses 
       SET name = ?, lat = ?, lng = ?, subscriber_id = ?, tower_id = ?, dish_model = ?, signal_dbm = ?, status = ?, notes = ?
       WHERE id = ?`,
      [
        name,
        lat,
        lng,
        subscriber_id || null,
        tower_id || null,
        dish_model || null,
        signal_dbm !== undefined && signal_dbm !== null ? parseInt(signal_dbm) : null,
        status,
        notes || '',
        id
      ]
    );

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Update house error:', error);
    return NextResponse.json({ error: 'خطأ في الخادم' }, { status: 500 });
  }
}

// DELETE /api/map/houses - Delete a house node
export async function DELETE(request: Request) {
  try {
    const session = await getSession();
    if (!session || (session.role !== 'admin' && session.role !== 'employee')) {
      return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'معرف البيت مطلوب' }, { status: 400 });
    }

    await execute('DELETE FROM map_houses WHERE id = ?', [id]);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Delete house error:', error);
    return NextResponse.json({ error: 'خطأ في الخادم' }, { status: 500 });
  }
}
