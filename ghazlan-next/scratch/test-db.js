const mysql = require('mysql2/promise');

async function testConnection() {
  const config = {
    host: 'mysql-208d7ab6-ismaelfarah991-2d88.e.aivencloud.com',
    port: 20978,
    user: 'avnadmin',
    password: 'AVNS_iAFrDx7cNfE1usZHsxQ',
    database: 'defaultdb',
    ssl: { rejectUnauthorized: false }
  };
  
  console.log('Connecting to Aiven MySQL (defaultdb)...');
  try {
    const conn = await mysql.createConnection(config);
    console.log('✅ Connection successful!');
    
    console.log('Switching database to ghazlan_net...');
    await conn.query('USE ghazlan_net');
    console.log('✅ Switched to ghazlan_net successfully!');
    
    const [rows] = await conn.query('SHOW TABLES');
    console.log('Existing tables count:', rows.length);
    console.log('Tables:', rows.map(r => Object.values(r)[0]));
    
    await conn.end();
  } catch (err) {
    console.error('❌ Connection failed:', err.message);
  }
}

testConnection();
