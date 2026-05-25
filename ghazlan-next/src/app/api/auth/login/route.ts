import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { signToken, verifyPassword, getCookieOptions } from '@/core/auth';
import { loginSchema } from '@/core/schemas';
import { RowDataPacket } from 'mysql2';

const MAX_LOGIN_ATTEMPTS = 5;
const LOCKOUT_WINDOW = 15 * 60 * 1000; // 15 minutes
const loginAttempts = new Map<string, { count: number; lastAttempt: number }>();

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { username, password } = loginSchema.parse(body);

    // Rate limiting
    const ip = request.headers.get('x-forwarded-for') || 'unknown';
    const attempt = loginAttempts.get(ip);
    const now = Date.now();
    if (attempt && attempt.count >= MAX_LOGIN_ATTEMPTS && now - attempt.lastAttempt < LOCKOUT_WINDOW) {
      const remaining = Math.ceil((LOCKOUT_WINDOW - (now - attempt.lastAttempt)) / 60000);
      return NextResponse.json(
        { error: `تم قفل الحساب. حاول بعد ${remaining} دقيقة` },
        { status: 429 }
      );
    }

    const rows = await query<Array<RowDataPacket>>(
      'SELECT id, username, password, full_name, role, phone, email, wallet_balance, is_active FROM users WHERE username = ? AND is_active = 1',
      [username]
    );

    const user = rows[0];
    if (!user) {
      trackFailedAttempt(ip);
      return NextResponse.json({ error: 'اسم المستخدم أو كلمة المرور غير صحيحة' }, { status: 401 });
    }

    const valid = await verifyPassword(password, user.password);
    if (!valid) {
      trackFailedAttempt(ip);
      return NextResponse.json({ error: 'اسم المستخدم أو كلمة المرور غير صحيحة' }, { status: 401 });
    }

    // Clear failed attempts on success
    loginAttempts.delete(ip);

    const token = await signToken({ id: user.id, role: user.role, username: user.username });

    try {
      const { logActionDirect } = require('@/lib/audit');
      await logActionDirect(user.id, user.username, 'تسجيل دخول', `تم تسجيل الدخول بنجاح بصلاحية: ${user.role}`, ip);
    } catch {}

    const response = NextResponse.json({
      user: {
        id: user.id,
        username: user.username,
        full_name: user.full_name,
        role: user.role,
        phone: user.phone,
        wallet_balance: user.wallet_balance,
      },
    });

    response.cookies.set('token', token, getCookieOptions());

    return response;
  } catch (error: any) {
    if (error.name === 'ZodError') {
      return NextResponse.json({ error: error.issues[0]?.message || 'بيانات غير صحيحة' }, { status: 400 });
    }
    return NextResponse.json({ error: 'حدث خطأ في الخادم' }, { status: 500 });
  }
}

function trackFailedAttempt(ip: string) {
  const existing = loginAttempts.get(ip);
  if (existing && Date.now() - existing.lastAttempt < LOCKOUT_WINDOW) {
    loginAttempts.set(ip, { count: existing.count + 1, lastAttempt: Date.now() });
  } else {
    loginAttempts.set(ip, { count: 1, lastAttempt: Date.now() });
  }
}
