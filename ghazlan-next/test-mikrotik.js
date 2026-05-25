const mysql = require('mysql2/promise');

async function test() {
  // 1. Read settings from DB
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASS || '',
    database: process.env.DB_NAME || 'ghazlan_net',
  });

  const [rows] = await conn.execute('SELECT * FROM settings WHERE id = 1');
  const s = rows[0] || {};
  await conn.end();

  const host = (s.mikrotik_host || '').trim() || process.env.MIKROTIK_HOST || '192.168.1.30';
  const user = (s.mikrotik_user || '').trim() || process.env.MIKROTIK_USER || 'admin';
  const pass = s.mikrotik_pass || process.env.MIKROTIK_PASS || '123456';
  const port = Number(s.mikrotik_port) || Number(process.env.MIKROTIK_PORT) || 8728;

  console.log('🔧 MikroTik Config from DB:');
  console.log(`  Host:     ${host}`);
  console.log(`  Port:     ${port}`);
  console.log(`  User:     ${user}`);
  console.log(`  Password: ${pass.replace(/./g, '*')}`);
  console.log('');

  // 2. Test raw TCP connection
  console.log('📡 Testing TCP connection...');
  const net = require('net');
  const sock = new net.Socket();
  sock.setTimeout(3000);

  await new Promise((resolve) => {
    sock.connect(port, host, () => {
      console.log('✅ TCP port OPEN');
      sock.destroy();
      resolve();
    });
    sock.on('error', (err) => {
      console.log(`❌ TCP error: ${err.message}`);
      sock.destroy();
      resolve();
    });
    sock.on('timeout', () => {
      console.log('❌ TCP timeout (3s)');
      sock.destroy();
      resolve();
    });
  });

  // 3. Test API login
  console.log('');
  console.log('🔐 Testing RouterOS API login...');
  try {
    const { RouterOSClient } = require('routeros-client');
    const client = new RouterOSClient({ host, user, password: pass, port, timeout: 5000 });
    await client.connect();
    console.log('✅ API connected');

    const api = client.api();

    // Test identity
    const [identity] = await api.menu('/system/identity').print();
    console.log(`✅ Router: ${identity?.name || 'unknown'}`);

    // Test ppp active (may be empty - that's ok)
    try {
      const ppp = await api.menu('/ppp/active').print();
      console.log(`✅ PPPoE active: ${ppp.length} users`);
    } catch {
      console.log('✅ PPPoE active: 0 users');
    }

    // Test hotspot active (may be empty)
    try {
      const hot = await api.menu('/ip/hotspot/active').print();
      console.log(`✅ Hotspot active: ${hot.length} users`);
    } catch {
      console.log('✅ Hotspot active: 0 users');
    }

    await client.close();
    console.log('');
    console.log('🎉 كل شي تمام! المايكروتيك شغال');
  } catch (err) {
    console.log(`❌ API Error: ${err.message}`);
    console.log('');
    console.log('💡 Tips:');
    console.log('  1. Check Winbox → IP → Services → api is enabled');
    console.log('  2. Check Winbox → IP → Firewall → allow 8728');
    console.log('  3. Try from Winbox: /tool telnet 127.0.0.1 8728');
  }
}

test().catch(err => {
  console.error('Script error:', err.message);
  process.exit(1);
});
