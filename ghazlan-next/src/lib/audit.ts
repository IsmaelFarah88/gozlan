import { execute } from './db';
import { getSession } from './auth';

export async function logAction(
  request: Request | null,
  action: string,
  details: string = ''
) {
  try {
    let userId: number | null = null;
    let username: string | null = null;
    let ipAddress: string = 'unknown';

    if (request) {
      ipAddress = request.headers.get('x-forwarded-for') || 'unknown';
    }

    const user = await getSession();
    if (user) {
      userId = user.id;
      username = user.username;
    }

    await execute(
      'INSERT INTO audit_logs (user_id, username, action, details, ip_address) VALUES (?, ?, ?, ?, ?)',
      [userId, username, action, details, ipAddress]
    );
  } catch (err) {
    console.error('Audit logger failed:', err);
  }
}

export async function logActionDirect(
  userId: number | null,
  username: string | null,
  action: string,
  details: string = '',
  ipAddress: string = 'unknown'
) {
  try {
    await execute(
      'INSERT INTO audit_logs (user_id, username, action, details, ip_address) VALUES (?, ?, ?, ?, ?)',
      [userId, username, action, details, ipAddress]
    );
  } catch (err) {
    console.error('Audit logger direct failed:', err);
  }
}
