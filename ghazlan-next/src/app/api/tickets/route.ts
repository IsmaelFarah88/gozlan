import { NextResponse } from 'next/server';
import { query, execute } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { RowDataPacket } from 'mysql2';

export async function GET(request: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (id) {
      // Get single ticket details
      const rows = await query<Array<RowDataPacket>>(
        `SELECT st.*, u.full_name as subscriber_name, u.phone as subscriber_phone 
         FROM support_tickets st 
         JOIN users u ON st.subscriber_id = u.id 
         WHERE st.id = ?`,
        [id]
      );
      if (rows.length === 0) {
        return NextResponse.json({ error: 'التذكرة غير موجودة' }, { status: 404 });
      }

      // Check access
      if (session.role === 'subscriber' && rows[0].subscriber_id !== session.id) {
        return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
      }

      return NextResponse.json({ ticket: rows[0] });
    }

    // List tickets
    let rows: RowDataPacket[];
    if (session.role === 'subscriber') {
      rows = await query<Array<RowDataPacket>>(
        'SELECT * FROM support_tickets WHERE subscriber_id = ? ORDER BY created_at DESC',
        [session.id]
      );
    } else {
      // Admin/Employee sees all tickets
      rows = await query<Array<RowDataPacket>>(
        `SELECT st.*, u.full_name as subscriber_name, emp.full_name as employee_name
         FROM support_tickets st 
         JOIN users u ON st.subscriber_id = u.id
         LEFT JOIN users emp ON st.assigned_employee_id = emp.id
         ORDER BY st.created_at DESC`
      );
    }

    return NextResponse.json({ tickets: rows });
  } catch (error) {
    console.error('Tickets GET error:', error);
    return NextResponse.json({ error: 'خطأ في الخادم' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await getSession();
    if (!session || session.role !== 'subscriber') {
      return NextResponse.json({ error: 'المشتركون فقط يمكنهم فتح تذاكر جديدة' }, { status: 401 });
    }

    const data = await request.json();
    const { title, description, priority } = data;

    if (!title || !description) {
      return NextResponse.json({ error: 'العنوان والتفاصيل مطلوبة' }, { status: 400 });
    }

    await execute(
      "INSERT INTO support_tickets (subscriber_id, title, description, status, priority) VALUES (?, ?, ?, 'open', ?)",
      [session.id, title, description, priority || 'medium']
    );

    const { logAction } = await import('@/lib/audit');
    await logAction(request, 'CREATE_TICKET', `Subscriber ${session.username} created support ticket: ${title}`);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Tickets POST error:', error);
    return NextResponse.json({ error: 'خطأ في الخادم' }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const session = await getSession();
    if (!session || (session.role !== 'admin' && session.role !== 'employee')) {
      return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
    }

    const data = await request.json();
    const { id, status, assigned_employee_id } = data;

    if (!id) {
      return NextResponse.json({ error: 'معرف التذكرة مطلوب' }, { status: 400 });
    }

    const sets: string[] = [];
    const params: any[] = [];

    if (status) {
      sets.push('status = ?');
      params.push(status);
    }
    if (assigned_employee_id !== undefined) {
      sets.push('assigned_employee_id = ?');
      params.push(assigned_employee_id);
    }

    if (sets.length === 0) {
      return NextResponse.json({ error: 'لا توجد حقول لتحديثها' }, { status: 400 });
    }

    params.push(id);
    await execute(`UPDATE support_tickets SET ${sets.join(', ')} WHERE id = ?`, params);

    const { logAction } = await import('@/lib/audit');
    await logAction(request, 'UPDATE_TICKET', `User ${session.username} updated ticket ID ${id}: Status=${status}, Assigned=${assigned_employee_id}`);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Tickets PUT error:', error);
    return NextResponse.json({ error: 'خطأ في الخادم' }, { status: 500 });
  }
}
