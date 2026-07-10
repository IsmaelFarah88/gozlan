const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');

function parseEnv() {
  const envPath = path.join(__dirname, '../.env.local');
  const config = {
    host: '127.0.0.1',
    user: 'root',
    password: '',
    database: 'ghazlan_net'
  };
  
  if (fs.existsSync(envPath)) {
    const lines = fs.readFileSync(envPath, 'utf8').split('\n');
    for (const line of lines) {
      const match = line.match(/^\s*([^#=]+)\s*=\s*(.*)?\s*$/);
      if (match) {
        const key = match[1].trim();
        let value = (match[2] || '').trim();
        if (value.startsWith('"') && value.endsWith('"')) value = value.slice(1, -1);
        if (value.startsWith("'") && value.endsWith("'")) value = value.slice(1, -1);
        
        if (key === 'DB_HOST') config.host = value;
        if (key === 'DB_USER') config.user = value;
        if (key === 'DB_PASS') config.password = value;
        if (key === 'DB_NAME') config.database = value;
      }
    }
  }
  return config;
}

async function run() {
  const config = parseEnv();
  console.log(`Connecting to database ${config.database} on ${config.host}...`);
  
  try {
    const conn = await mysql.createConnection({
      host: config.host,
      user: config.user,
      password: config.password,
      database: config.database
    });

    // 1. Create device_tokens table
    console.log('Checking device_tokens table...');
    await conn.execute(`
      CREATE TABLE IF NOT EXISTS device_tokens (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        token VARCHAR(500) NOT NULL UNIQUE,
        device_type VARCHAR(50) DEFAULT 'android',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
    console.log('device_tokens table checked/created successfully!');

    // 2. Add remote app configuration columns to settings table if they don't exist
    console.log('Checking settings table columns...');
    const [columns] = await conn.execute('SHOW COLUMNS FROM settings');
    const columnNames = columns.map(c => c.Field);

    const colsToAdd = [
      { name: 'app_update_url', type: 'VARCHAR(255) DEFAULT NULL' },
      { name: 'app_force_update', type: 'INT DEFAULT 0' },
      { name: 'app_min_version', type: 'INT DEFAULT 1' },
      { name: 'app_maintenance_mode', type: 'INT DEFAULT 0' },
      { name: 'app_maintenance_message', type: 'TEXT DEFAULT NULL' }
    ];

    for (const col of colsToAdd) {
      if (!columnNames.includes(col.name)) {
        console.log(`Adding column ${col.name} to settings table...`);
        await conn.execute(`ALTER TABLE settings ADD COLUMN ${col.name} ${col.type}`);
        console.log(`Column ${col.name} added successfully.`);
      } else {
        console.log(`Column ${col.name} already exists.`);
      }
    }

    await conn.end();
    console.log('Database migration check completed successfully!');
  } catch (error) {
    console.error('Migration failed:', error);
  } finally {
    process.exit(0);
  }
}

run();
