import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { writeFile, mkdir } from 'fs/promises';
import path from 'path';

export async function POST(request: Request) {
  try {
    const user = await getSession();
    if (!user) {
      return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    if (!file) {
      return NextResponse.json({ error: 'الملف مطلوب' }, { status: 400 });
    }

    const ext = file.name.split('.').pop() || 'bin';
    const allowedExts = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'pdf', 'doc', 'docx', 'xls', 'xlsx', 'txt', 'zip', 'rar', 'heic', 'heif', 'jfif'];
    if (!allowedExts.includes(ext.toLowerCase())) {
      return NextResponse.json({ error: 'نوع الملف غير مسموح' }, { status: 400 });
    }

    if (file.size > 20 * 1024 * 1024) {
      return NextResponse.json({ error: 'حجم الملف يتجاوز 20MB' }, { status: 400 });
    }

    const type = formData.get('type') as string | null;
    const folderName = type === 'id' ? 'ids' : 'chat';
    const dir = path.join(process.cwd(), 'public', 'uploads', folderName);
    await mkdir(dir, { recursive: true });

    const uniqueName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const buffer = Buffer.from(await file.arrayBuffer());
    await writeFile(path.join(dir, uniqueName), buffer);

    return NextResponse.json({
      success: true,
      url: `/uploads/${folderName}/${uniqueName}`,
    });
  } catch (error) {
    console.error('Upload error:', error);
    return NextResponse.json({ error: 'فشل رفع الملف' }, { status: 500 });
  }
}
