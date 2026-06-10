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
    const newColumns = [
      { name: 'total_bytes_in', definition: 'ALTER TABLE subscribers ADD COLUMN total_bytes_in BIGINT DEFAULT 0' },
      { name: 'total_bytes_out', definition: 'ALTER TABLE subscribers ADD COLUMN total_bytes_out BIGINT DEFAULT 0' },
      { name: 'last_bytes_in', definition: 'ALTER TABLE subscribers ADD COLUMN last_bytes_in BIGINT DEFAULT 0' },
      { name: 'last_bytes_out', definition: 'ALTER TABLE subscribers ADD COLUMN last_bytes_out BIGINT DEFAULT 0' },
      { name: 'active_session_id', definition: 'ALTER TABLE subscribers ADD COLUMN active_session_id VARCHAR(100) DEFAULT NULL' }
    ];

    // Check existing columns
    const [columns] = await connection.execute('SHOW COLUMNS FROM subscribers');
    const existingColumnNames = columns.map(c => c.Field);

    for (const col of newColumns) {
      if (existingColumnNames.includes(col.name)) {
        console.log(`⚠️ Column "${col.name}" already exists in subscribers table.`);
      } else {
        console.log(`🏗️ Adding column "${col.name}"...`);
        await connection.execute(col.definition);
        console.log(`✅ Column "${col.name}" added successfully.`);
      }
    }

    console.log('🎉 Database migration completed successfully!');
  } catch (error) {
    console.error('❌ Error updating database:', error);
    process.exit(1);
  } finally {
    await connection.end();
  }
}

main();
