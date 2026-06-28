import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { writeFile, mkdir } from 'fs/promises';
import path from 'path';
import { getUploadDir } from '@/lib/upload-path';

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
    const uniqueName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const buffer = Buffer.from(await file.arrayBuffer());

    // 1. Save to public uploads
    const publicDir = path.join(process.cwd(), 'public', 'uploads', folderName);
    let publicSaved = false;
    try {
      await mkdir(publicDir, { recursive: true });
      await writeFile(path.join(publicDir, uniqueName), buffer);
      publicSaved = true;
    } catch (err) {
      console.error('Failed to write to public uploads:', err);
    }

    // 2. Save to persistent uploads
    const persistentDir = path.join(getUploadDir(), folderName);
    let persistentSaved = false;
    try {
      await mkdir(persistentDir, { recursive: true });
      await writeFile(path.join(persistentDir, uniqueName), buffer);
      persistentSaved = true;
    } catch (err) {
      console.error('Failed to write to persistent uploads:', err);
    }

    // If both failed, return error
    if (!publicSaved && !persistentSaved) {
      return NextResponse.json({ error: 'فشل حفظ الملف على الخادم' }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      url: `/uploads/${folderName}/${uniqueName}`,
    });
  } catch (error) {
    console.error('Upload error:', error);
    return NextResponse.json({ error: 'فشل رفع الملف' }, { status: 500 });
  }
}

