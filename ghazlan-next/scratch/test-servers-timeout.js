const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const net = require('net');

async function main() {
  console.log('🔄 Loading environment from .env.local...');
  const envPath = path.join(__dirname, '..', '.env.local');
  const env = {};
  if (fs.existsSync(envPath)) {
    const content = fs.readFileSync(envPath, 'utf8');
    content.split(/\r?\n/).forEach(line => {
      const trimmedLine = line.trim();
      if (!trimmedLine || trimmedLine.startsWith('#')) return;
      const parts = trimmedLine.split('=');
      if (parts.length >= 2) {
        const key = parts[0].trim();
        let val = parts.slice(1).join('=').trim();
        if (val.startsWith('"') && val.endsWith('"')) val = val.slice(1, -1);
        if (val.startsWith("'") && val.endsWith("'")) val = val.slice(1, -1);
        env[key] = val;
      }
    });
  }

  const dbConfig = {
    host: env.DB_HOST || '127.0.0.1',
    user: env.DB_USER || 'root',
    password: env.DB_PASS || '',
    database: env.DB_NAME || 'ghazlan_net'
  };

  console.log(`📡 Connecting to database ${dbConfig.database} on ${dbConfig.host}...`);
  const connection = await mysql.createConnection(dbConfig);

  try {
    const [servers] = await connection.execute('SELECT * FROM mikrotik_servers');
    console.log(`Found ${servers.length} servers in DB.`);

    for (const server of servers) {
      console.log(`\n-------------------------------------`);
      console.log(`Server: ${server.name} (ID: ${server.id})`);
      console.log(`Host: ${server.host}, Port: ${server.port}, User: ${server.username}, Pass: ${server.password}`);

      // TCP Test
      console.log(`Testing TCP connection to ${server.host}:${server.port}...`);
      const sock = new net.Socket();
      sock.setTimeout(3000);
      const tcpSuccess = await new Promise((resolve) => {
        sock.connect(server.port, server.host, () => {
          console.log(`✅ TCP port ${server.port} is OPEN`);
          sock.destroy();
          resolve(true);
        });
        sock.on('error', (err) => {
          console.log(`❌ TCP error: ${err.message}`);
          sock.destroy();
          resolve(false);
        });
        sock.on('timeout', () => {
          console.log(`❌ TCP timeout (3s)`);
          sock.destroy();
          resolve(false);
        });
      });

      if (!tcpSuccess) continue;

      // API Test with absolute 5s timeout
      try {
        const { RouterOSClient } = require('routeros-client');
        const client = new RouterOSClient({
          host: server.host,
          user: server.username,
          password: server.password,
          port: server.port,
          timeout: 5000
        });
        console.log('Connecting to MikroTik API...');
        await Promise.race([
          client.connect(),
          new Promise((_, reject) => setTimeout(() => reject(new Error('Absolute API connection timeout (5s)')), 5000))
        ]);
        console.log('✅ Connected successfully to MikroTik API!');
        const api = client.api();
        const [identity] = await api.menu('/system/identity').print();
        console.log(`Router identity: ${identity?.name || 'unknown'}`);
        await client.close();
      } catch (err) {
        console.log(`❌ MikroTik API connection failed: ${err.message}`);
      }
    }
  } catch (error) {
    console.error('❌ Error testing servers:', error);
  } finally {
    await connection.end();
  }
}

main();
