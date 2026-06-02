const mysql = require('mysql2/promise');

async function test() {
  console.log('🔄 Attempting to connect to MySQL...');
  const start = Date.now();
  try {
    const conn = await mysql.createConnection({
      host: '127.0.0.1',
      user: 'root',
      password: '',
      database: 'ghazlan_net'
    });
    console.log(`✅ Connected in ${Date.now() - start}ms`);
    
    console.log('🔍 Querying users...');
    const [rows] = await conn.execute('SELECT id, username, role FROM users LIMIT 1');
    console.log('🎉 Query successful:', rows);
    
    await conn.end();
  } catch (error) {
    console.error(`❌ Connection failed after ${Date.now() - start}ms:`, error);
  }
}

test();
