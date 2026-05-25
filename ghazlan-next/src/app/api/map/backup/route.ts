import { NextResponse } from 'next/server';
import { query, execute, transaction } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { RowDataPacket } from 'mysql2';

// GET /api/map/backup - Export all towers and houses as JSON
export async function GET() {
  try {
    const session = await getSession();
    if (!session || (session.role !== 'admin' && session.role !== 'employee')) {
      return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
    }

    const towers = await query<Array<RowDataPacket>>('SELECT * FROM map_towers');
    const houses = await query<Array<RowDataPacket>>('SELECT * FROM map_houses');

    return NextResponse.json({
      towers,
      houses,
    });
  } catch (error) {
    console.error('Export map error:', error);
    return NextResponse.json({ error: 'خطأ في الخادم' }, { status: 500 });
  }
}

// POST /api/map/backup - Restore towers and houses from JSON
export async function POST(request: Request) {
  try {
    const session = await getSession();
    if (!session || session.role !== 'admin') {
      return NextResponse.json({ error: 'غير مصرح - للمدير فقط' }, { status: 401 });
    }

    const data = await request.json();
    const { towers, houses } = data;

    if (!Array.isArray(towers) || !Array.isArray(houses)) {
      return NextResponse.json({ error: 'ملف النسخ الاحتياطي غير صالح' }, { status: 400 });
    }

    await transaction(async () => {
      // 1. Delete all existing houses and towers (temporarily disable check constraints if needed)
      await execute('DELETE FROM map_houses');
      await execute('DELETE FROM map_towers');

      // 2. Insert towers (retaining their IDs if provided, to keep house links valid)
      for (const tower of towers) {
        await execute(
          `INSERT INTO map_towers (id, name, lat, lng, status, notes, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [
            tower.id,
            tower.name,
            tower.lat,
            tower.lng,
            tower.status || 'active',
            tower.notes || '',
            tower.created_at ? new Date(tower.created_at) : new Date()
          ]
        );
      }

      // 3. Insert houses
      for (const house of houses) {
        await execute(
          `INSERT INTO map_houses (id, name, lat, lng, subscriber_id, tower_id, dish_model, signal_dbm, status, notes, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            house.id,
            house.name,
            house.lat,
            house.lng,
            house.subscriber_id || null,
            house.tower_id || null,
            house.dish_model || null,
            house.signal_dbm !== undefined && house.signal_dbm !== null ? parseInt(house.signal_dbm) : null,
            house.status || 'active',
            house.notes || '',
            house.created_at ? new Date(house.created_at) : new Date()
          ]
        );
      }
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Restore map error:', error);
    return NextResponse.json({ error: 'خطأ في استعادة البيانات: ' + (error as any).message }, { status: 500 });
  }
}
