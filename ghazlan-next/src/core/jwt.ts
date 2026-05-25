import { SignJWT, jwtVerify } from 'jose';
import { UserRole } from '@/lib/types';

const JWT_SECRET = process.env.JWT_SECRET || 'ghazlan-net-secret-key-2026';

export async function signToken(payload: { id: number; role: UserRole; username: string }): Promise<string> {
  const secret = new TextEncoder().encode(JWT_SECRET);
  return new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('24h')
    .sign(secret);
}

export async function verifyToken(token: string): Promise<{ id: number; role: UserRole; username: string } | null> {
  try {
    const secret = new TextEncoder().encode(JWT_SECRET);
    const { payload } = await jwtVerify(token, secret);
    return payload as unknown as { id: number; role: UserRole; username: string };
  } catch (err) {
    console.error('verifyToken error in middleware:', err);
    return null;
  }
}
