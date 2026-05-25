import { NextResponse } from 'next/server';
import { query, execute } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { RowDataPacket } from 'mysql2';

export async function POST(request: Request) {
  return NextResponse.json({ error: 'هذه الميزة غير مفعلة' }, { status: 400 });
}
