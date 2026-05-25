import { NextResponse } from 'next/server';
import { query, execute } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { RowDataPacket } from 'mysql2';

// GET /api/map/towers - Get all towers
export async function GET() {
  try {
    const session = await getSession();
    if (!session || (session.role !== 'admin' && session.role !== 'employee')) {
      return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
    }

    const rows = await query<Array<RowDataPacket>>(
      'SELECT * FROM map_towers ORDER BY name ASC'
    );
    return NextResponse.json({ towers: rows });
  } catch (error) {
    console.error('Get towers error:', error);
    return NextResponse.json({ error: 'خطأ في الخادم' }, { status: 500 });
  }
}

// POST /api/map/towers - Create a new tower
export async function POST(request: Request) {
  try {
    const session = await getSession();
    if (!session || (session.role !== 'admin' && session.role !== 'employee')) {
      return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
    }

    const data = await request.json();
    const { name, lat, lng, status, notes } = data;

    if (!name || lat === undefined || lng === undefined) {
      return NextResponse.json({ error: 'الاسم والإحداثيات مطلوبة' }, { status: 400 });
    }

    const result = await execute(
      `INSERT INTO map_towers (name, lat, lng, status, notes)
       VALUES (?, ?, ?, ?, ?)`,
      [name, lat, lng, status || 'active', notes || '']
    );

    return NextResponse.json({ success: true, tower_id: result.insertId });
  } catch (error) {
    console.error('Create tower error:', error);
    return NextResponse.json({ error: 'خطأ في الخادم' }, { status: 500 });
  }
}

// PUT /api/map/towers - Update a tower
export async function PUT(request: Request) {
  try {
    const session = await getSession();
    if (!session || (session.role !== 'admin' && session.role !== 'employee')) {
      return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
    }

    const data = await request.json();
    const { id, name, lat, lng, status, notes } = data;

    if (!id || !name || lat === undefined || lng === undefined) {
      return NextResponse.json({ error: 'البيانات غير كاملة' }, { status: 400 });
    }

    await execute(
      `UPDATE map_towers 
       SET name = ?, lat = ?, lng = ?, status = ?, notes = ?
       WHERE id = ?`,
      [name, lat, lng, status, notes || '', id]
    );

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Update tower error:', error);
    return NextResponse.json({ error: 'خطأ في الخادم' }, { status: 500 });
  }
}

// DELETE /api/map/towers - Delete a tower
export async function DELETE(request: Request) {
  try {
    const session = await getSession();
    if (!session || (session.role !== 'admin' && session.role !== 'employee')) {
      return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'معرف البرج مطلوب' }, { status: 400 });
    }

    // Set tower_id to NULL in map_houses for connected houses
    await execute('UPDATE map_houses SET tower_id = NULL WHERE tower_id = ?', [id]);
    await execute('DELETE FROM map_towers WHERE id = ?', [id]);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Delete tower error:', error);
    return NextResponse.json({ error: 'خطأ في الخادم' }, { status: 500 });
  }
}
