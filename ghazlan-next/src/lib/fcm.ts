import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { query } from '@/lib/db';
import { RowDataPacket } from 'mysql2';

// Path to the Firebase Service Account private key file
const KEY_PATH = path.join(process.cwd(), 'firebase-key.json');

// Helper to sign JWT using RS256 algorithm natively
function signJwt(payload: any, privateKey: string): string {
  const header = { alg: 'RS256', typ: 'JWT' };
  const base64Header = Buffer.from(JSON.stringify(header)).toString('base64url');
  const base64Payload = Buffer.from(JSON.stringify(payload)).toString('base64url');
  
  const sign = crypto.createSign('RSA-SHA256');
  sign.update(`${base64Header}.${base64Payload}`);
  const signature = sign.sign(privateKey, 'base64url');
  
  return `${base64Header}.${base64Payload}.${signature}`;
}

// Helper to obtain Google OAuth2 Access Token using the service account credentials
async function getAccessToken(serviceAccount: any): Promise<string> {
  const iat = Math.floor(Date.now() / 1000);
  const exp = iat + 3600;
  
  const payload = {
    iss: serviceAccount.client_email,
    scope: 'https://www.googleapis.com/auth/firebase.messaging',
    aud: 'https://oauth2.googleapis.com/token',
    exp,
    iat
  };
  
  const jwt = signJwt(payload, serviceAccount.private_key);
  
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: `grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer&assertion=${jwt}`
  });
  
  const data = await res.json();
  if (data.access_token) {
    return data.access_token;
  }
  throw new Error(data.error_description || data.error || 'Failed to obtain OAuth2 access token');
}

// Sends a single message using FCM v1 HTTP API
async function sendSingleFcmMessage(serviceAccount: any, token: string, title: string, body: string, dataPayload?: any) {
  const accessToken = await getAccessToken(serviceAccount);
  const projectId = serviceAccount.project_id;
  
  const payload = {
    message: {
      token,
      notification: {
        title,
        body
      },
      data: dataPayload ? Object.keys(dataPayload).reduce((acc: any, key) => {
        acc[key] = String(dataPayload[key]);
        return acc;
      }, {}) : {}
    }
  };
  
  const res = await fetch(`https://fcm.googleapis.com/v1/projects/${projectId}/messages:send`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(payload)
  });
  
  return await res.json();
}

/**
 * Sends a real-time push notification via FCM to all registered devices of a given user.
 * Falls back gracefully if the firebase-key.json is missing.
 */
export async function sendPushNotification(userId: number, title: string, message: string, dataPayload?: any) {
  try {
    if (!fs.existsSync(KEY_PATH)) {
      console.warn('⚠️ FCM Warning: firebase-key.json not found in root. Push notification skipped.');
      return;
    }
    
    const keyData = JSON.parse(fs.readFileSync(KEY_PATH, 'utf8'));
    
    // Fetch registered device tokens for the user
    const tokens = await query<Array<RowDataPacket>>(
      'SELECT token FROM device_tokens WHERE user_id = ?',
      [userId]
    );
    
    if (tokens.length === 0) {
      console.log(`ℹ️ FCM Info: No registered device tokens found for user ID: ${userId}`);
      return;
    }
    
    console.log(`Sending FCM push notifications to ${tokens.length} device(s) for user ID: ${userId}...`);
    for (const t of tokens) {
      try {
        const response = await sendSingleFcmMessage(keyData, t.token, title, message, dataPayload);
        if (response.error) {
          console.error(`FCM Error sending to token:`, response.error);
          // Auto-clean expired/invalid tokens
          if (response.error.status === 'INVALID_ARGUMENT' || response.error.status === 'NOT_FOUND' || response.error.code === 404) {
            const { execute } = require('@/lib/db');
            await execute('DELETE FROM device_tokens WHERE token = ?', [t.token]);
            console.log(`FCM Cleanup: Deleted invalid device token: ${t.token}`);
          }
        } else {
          console.log(`FCM Success: Push delivered to token successfully!`);
        }
      } catch (err) {
        console.error(`FCM: Error sending to specific token:`, err);
      }
    }
  } catch (error) {
    console.error('FCM: sendPushNotification error:', error);
  }
}
