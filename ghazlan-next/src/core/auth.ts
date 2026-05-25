import { cookies } from 'next/headers';
import { query } from '@/lib/db';
import { RowDataPacket } from 'mysql2';
import { User, UserRole } from '@/lib/types';
import { signToken as signTokenJwt, verifyToken as verifyTokenJwt } from './jwt';

const bcrypt = require('bcryptjs');

const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
  throw new Error(
    'JWT_SECRET environment variable is required. Generate one with: openssl rand -base64 32'
  );
}

const COOKIE_MAX_AGE = 60 * 60 * 24; // 24 hours in seconds

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function signToken(payload: { id: number; role: UserRole; username: string }): Promise<string> {
  return signTokenJwt(payload);
}

export async function verifyToken(token: string): Promise<{ id: number; role: UserRole; username: string } | null> {
  return verifyTokenJwt(token);
}

export async function getSession(): Promise<User | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get('token')?.value;
  if (!token) return null;

  const decoded = await verifyToken(token);
  if (!decoded) return null;

  const rows = await query<Array<User & RowDataPacket>>(
    'SELECT id, username, full_name, role, phone, email, wallet_balance, is_active FROM users WHERE id = ? AND is_active = 1',
    [decoded.id]
  );
  return rows[0] || null;
}

export async function requireAuth(roles?: UserRole[]): Promise<User> {
  const user = await getSession();
  if (!user) throw new Error('Unauthorized');
  if (roles && !roles.includes(user.role)) throw new Error('Forbidden');
  return user;
}

export function getRoleTitle(role: UserRole): string {
  const titles: Record<UserRole, string> = {
    admin: 'المدير',
    employee: 'موظف',
    agent: 'وكيل',
    subscriber: 'مشترك',
  };
  return titles[role];
}

export function getCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path: '/',
    maxAge: COOKIE_MAX_AGE,
  };
}
