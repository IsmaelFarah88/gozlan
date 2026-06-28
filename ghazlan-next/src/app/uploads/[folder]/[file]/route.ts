import { NextResponse } from 'next/server';
import { promises as fs } from 'fs';
import path from 'path';
import { getUploadDir } from '@/lib/upload-path';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ folder: string; file: string }> }
) {
  try {
    const { folder, file } = await params;

    // Validate folder to prevent path traversal
    if (folder !== 'ids' && folder !== 'chat') {
      return new NextResponse('Not Found', { status: 404 });
    }

    // Extract basename of the file to prevent directory traversal
    const safeFile = path.basename(file);

    // 1. Try to read from the persistent uploads directory (primary source of truth)
    const persistentDir = getUploadDir();
    const persistentFilePath = path.join(persistentDir, folder, safeFile);

    try {
      const fileBuffer = await fs.readFile(persistentFilePath);
      return new NextResponse(fileBuffer, {
        headers: {
          'Content-Type': getContentType(safeFile),
          'Cache-Control': 'public, max-age=31536000, immutable',
        },
      });
    } catch (persistentErr) {
      // Log for debug
      console.warn(`File not found in persistent directory: ${persistentFilePath}`);

      // 2. Try to read from the public/uploads folder as a fallback
      const publicFilePath = path.join(process.cwd(), 'public', 'uploads', folder, safeFile);
      try {
        const fileBuffer = await fs.readFile(publicFilePath);
        return new NextResponse(fileBuffer, {
          headers: {
            'Content-Type': getContentType(safeFile),
            'Cache-Control': 'public, max-age=31536000, immutable',
          },
        });
      } catch (publicErr) {
        return new NextResponse('File Not Found', { status: 404 });
      }
    }
  } catch (error) {
    console.error('Error serving file:', error);
    return new NextResponse('Internal Server Error', { status: 500 });
  }
}

function getContentType(filename: string): string {
  const ext = path.extname(filename).toLowerCase();
  switch (ext) {
    case '.jpg':
    case '.jpeg':
      return 'image/jpeg';
    case '.png':
      return 'image/png';
    case '.gif':
      return 'image/gif';
    case '.webp':
      return 'image/webp';
    case '.heic':
      return 'image/heic';
    case '.heif':
      return 'image/heif';
    case '.jfif':
      return 'image/jfif';
    case '.pdf':
      return 'application/pdf';
    case '.doc':
      return 'application/msword';
    case '.docx':
      return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
    case '.xls':
      return 'application/vnd.ms-excel';
    case '.xlsx':
      return 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
    case '.txt':
      return 'text/plain';
    case '.zip':
      return 'application/zip';
    case '.rar':
      return 'application/x-rar-compressed';
    default:
      return 'application/octet-stream';
  }
}
