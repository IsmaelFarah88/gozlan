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
  
  console.log('Connecting to Aiven MySQL...');
  try {
    const conn = await mysql.createConnection(config);
    console.log('✅ Connection successful!');
    
    const [rows] = await conn.query('SHOW TABLES');
    console.log('Existing tables count:', rows.length);
    console.log('Tables:', rows.map(r => Object.values(r)[0]));
    
    await conn.end();
  } catch (err) {
    console.error('❌ Connection failed:', err.message);
  }
}

testConnection();
