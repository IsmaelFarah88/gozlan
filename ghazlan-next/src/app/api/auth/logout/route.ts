import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { logAction } from '@/lib/audit';

export async function POST(request: Request) {
  try {
    const user = await getSession();
    if (user) {
      await logAction(request, 'تسجيل خروج', `تم تسجيل الخروج للحساب: ${user.username}`);
    }
  } catch {}

  const response = NextResponse.json({ success: true });
  response.cookies.set('token', '', { httpOnly: true, maxAge: 0, path: '/' });
  return response;
}
