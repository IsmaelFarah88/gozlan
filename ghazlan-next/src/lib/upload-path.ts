import path from 'path';
import os from 'os';
import fs from 'fs';

export function getUploadDir(): string {
  if (process.env.UPLOAD_DIR) {
    return process.env.UPLOAD_DIR;
  }

  // Target a folder next to the project directory to prevent build/git wipes
  const parentDir = path.join(process.cwd(), '..', 'ghazlan_uploads');
  try {
    // Check if we can write to it or create it
    if (!fs.existsSync(parentDir)) {
      fs.mkdirSync(parentDir, { recursive: true });
    }
    // Test write permission
    const testFile = path.join(parentDir, '.write-test');
    fs.writeFileSync(testFile, 'test');
    fs.unlinkSync(testFile);
    return parentDir;
  } catch (e) {
    // If not writeable, fallback to home directory
    const fallbackDir = path.join(os.homedir(), 'ghazlan_uploads');
    try {
      if (!fs.existsSync(fallbackDir)) {
        fs.mkdirSync(fallbackDir, { recursive: true });
      }
      return fallbackDir;
    } catch (_) {
      // Ultimate fallback inside the project if all else fails
      return path.join(process.cwd(), 'public', 'uploads');
    }
  }
}
