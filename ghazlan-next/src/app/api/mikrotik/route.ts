import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { getAllServers, testConnection, getOnlineUsers, getActiveCount } from '@/lib/mikrotik';

export async function GET() {
  try {
    const user = await getSession();
    if (!user || (user.role !== 'admin' && user.role !== 'employee')) {
      return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
    }

    const servers = await getAllServers();
    const results = await Promise.all(servers.map(async (server) => {
      const [test, count] = await Promise.all([
        testConnection(server.id),
        getActiveCount(server.id),
      ]);
      return {
        id: server.id,
        name: server.name,
        host: server.host,
        type: server.type,
        location: server.location,
        connection: test,
        active_count: count,
      };
    }));

    return NextResponse.json({ servers: results });
  } catch (error) {
    return NextResponse.json({ error: 'خطأ في الخادم' }, { status: 500 });
  }
}
