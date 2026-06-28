const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

async function main() {
  const sqlPath = 'C:\\Users\\GAZLAN.NET\\Desktop\\ghazlan_net.sql';
  console.log(`Checking if SQL file exists at: ${sqlPath}`);
  
  if (!fs.existsSync(sqlPath)) {
    console.error(`❌ SQL file not found at ${sqlPath}. Please make sure the filename and path are correct.`);
    process.exit(1);
  }
  
  console.log('📖 Reading SQL file...');
  const sqlContent = fs.readFileSync(sqlPath, 'utf8');
  console.log(`SQL file size: ${sqlContent.length} characters.`);

  console.log('🔌 Connecting to local MySQL server...');
  const conn = await mysql.createConnection({
    host: '127.0.0.1',
    user: 'root',
    password: '',
    multipleStatements: true
  });

  console.log('🛠️ Creating database if it does not exist...');
  await conn.query('CREATE DATABASE IF NOT EXISTS ghazlan_net CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci');
  
  console.log('📁 Switching to database ghazlan_net...');
  await conn.query('USE ghazlan_net');

  console.log('📥 Importing SQL database dump (this might take a moment)...');
  await conn.query(sqlContent);
  
  console.log('✅ Database imported successfully!');
  await conn.end();
}

main().catch(err => {
  console.error('❌ Database import failed:', err);
  process.exit(1);
});
