const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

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
    console.log('--- SHOW TABLES ---');
    const [tables] = await connection.execute('SHOW TABLES');
    console.log(tables);

    console.log('\n--- DESCRIBE subscribers ---');
    const [columns] = await connection.execute('DESCRIBE subscribers');
    console.log(columns.map(c => ({ Field: c.Field, Type: c.Type, Null: c.Null, Key: c.Key, Default: c.Default })));

    console.log('\n--- SELECT * FROM mikrotik_servers ---');
    const [servers] = await connection.execute('SELECT * FROM mikrotik_servers');
    console.log(servers);

    console.log('\n--- SELECT id, username, total_bytes_in, total_bytes_out FROM subscribers LIMIT 10 ---');
    try {
      const [subs] = await connection.execute('SELECT id, username, total_bytes_in, total_bytes_out FROM subscribers LIMIT 10');
      console.log(subs);
    } catch (err) {
      console.log('Error reading traffic columns:', err.message);
    }
  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await connection.end();
  }
}

main();
