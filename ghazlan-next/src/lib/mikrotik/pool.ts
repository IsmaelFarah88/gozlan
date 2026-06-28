const { RouterOSClient } = require('routeros-client');

interface PoolEntry {
  client: any;
  lastUsed: number;
  inUse: boolean;
  serverId: string;
}

const pool = new Map<string, PoolEntry>();
const POOL_MAX_AGE = 120_000;
const CLEANUP_INTERVAL = 30_000;
const PING_TIMEOUT = 5000;
const CONNECT_TIMEOUT = 8000;

setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of pool) {
    if (!entry.inUse && (now - entry.lastUsed) > POOL_MAX_AGE) {
      closeClient(entry.client);
      pool.delete(key);
    }
  }
}, CLEANUP_INTERVAL).unref();

function closeClient(client: any) {
  try {
    if (client && typeof client.close === 'function') {
      client.close().catch(() => {});
    }
  } catch {}
}

function makeKey(config: { host: string; username: string; port?: number }): string {
  return `${config.host}:${config.port || 8728}:${config.username}`;
}

async function tryPing(client: any): Promise<boolean> {
  try {
    const api = client.api();
    await Promise.race([
      api.menu('/system/identity').print(),
      new Promise((_, reject) => setTimeout(() => reject(new Error('ping timeout')), PING_TIMEOUT)),
    ]);
    return true;
  } catch {
    return false;
  }
}

export async function getConnection(config: { host: string; username: string; password: string; port?: number }): Promise<any> {
  const key = makeKey(config);
  const existing = pool.get(key);

  // Return existing connection if healthy
  if (existing && !existing.inUse) {
    const alive = await tryPing(existing.client);
    if (alive) {
      existing.inUse = true;
      existing.lastUsed = Date.now();
      return existing.client;
    }
    // Dead connection — clean up
    closeClient(existing.client);
    pool.delete(key);
  }

  // Create new connection
  const client = new RouterOSClient({
    host: config.host,
    user: config.username,
    password: config.password,
    port: config.port || 8728,
    timeout: CONNECT_TIMEOUT,
  });

  try {
    await Promise.race([
      client.connect(),
      new Promise((_, reject) => setTimeout(() => reject(new Error('connect timeout')), CONNECT_TIMEOUT)),
    ]);
  } catch (err) {
    closeClient(client);
    throw err;
  }

  pool.set(key, { client, lastUsed: Date.now(), inUse: true, serverId: key });
  return client;
}

export function releaseConnection(config: { host: string; username: string; port?: number }): void {
  const key = makeKey(config);
  const entry = pool.get(key);
  if (entry) {
    entry.inUse = false;
    entry.lastUsed = Date.now();
  }
}

export async function closeConnection(config: { host: string; username: string; port?: number }): Promise<void> {
  const key = makeKey(config);
  const entry = pool.get(key);
  if (entry) {
    closeClient(entry.client);
    pool.delete(key);
  }
}

export function getPoolSize(): number {
  return pool.size;
}
