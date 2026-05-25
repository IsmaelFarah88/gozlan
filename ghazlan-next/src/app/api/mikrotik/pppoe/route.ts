import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { getPppSecrets, addPppSecret, updatePppSecret, deletePppSecret } from '@/lib/mikrotik';

export async function GET(request: Request) {
  try {
    const user = await getSession();
    if (!user || user.role !== 'admin') {
      return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const serverId = Number(searchParams.get('server_id'));
    if (!serverId) {
      return NextResponse.json({ error: 'معرف السيرفر مطلوب' }, { status: 400 });
    }

    const secrets = await getPppSecrets(serverId);
    return NextResponse.json({ secrets });
  } catch (error) {
    return NextResponse.json({ error: 'خطأ في الخادم' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const user = await getSession();
    if (!user || user.role !== 'admin') {
      return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
    }

    const data = await request.json();
    const { server_id, name, password, service, profile, comment, disabled } = data;

    if (!server_id || !name || !password) {
      return NextResponse.json({ error: 'معرف السيرفر واسم المستخدم وكلمة المرور مطلوبون' }, { status: 400 });
    }

    const result = await addPppSecret(server_id, { name, password, service, profile, comment, disabled });
    return NextResponse.json(result);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'خطأ في الخادم' }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const user = await getSession();
    if (!user || user.role !== 'admin') {
      return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
    }

    const data = await request.json();
    const { server_id, id, ...fields } = data;

    if (!server_id || !id) {
      return NextResponse.json({ error: 'معرف السيرفر ومعرف السر مطلوبان' }, { status: 400 });
    }

    const result = await updatePppSecret(server_id, id, fields);
    return NextResponse.json(result);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'خطأ في الخادم' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const user = await getSession();
    if (!user || user.role !== 'admin') {
      return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const serverId = Number(searchParams.get('server_id'));
    const id = searchParams.get('id');

    if (!serverId || !id) {
      return NextResponse.json({ error: 'معرف السيرفر ومعرف السر مطلوبان' }, { status: 400 });
    }

    const result = await deletePppSecret(serverId, id);
    return NextResponse.json(result);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'خطأ في الخادم' }, { status: 500 });
  }
}
