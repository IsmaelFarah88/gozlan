const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');

// Load environment variables from .env.local for local DB
let localConfig = {
  host: '127.0.0.1',
  port: 3306,
  user: 'root',
  password: '',
  database: 'ghazlan_net'
};

try {
  const envPath = path.resolve(__dirname, '../.env.local');
  if (fs.existsSync(envPath)) {
    const envConfig = fs.readFileSync(envPath, 'utf-8');
    envConfig.split(/\r?\n/).forEach((line) => {
      const trimmedLine = line.trim();
      if (!trimmedLine || trimmedLine.startsWith('#')) return;
      const parts = trimmedLine.split('=');
      if (parts.length >= 2) {
        const key = parts[0].trim();
        let val = parts.slice(1).join('=').trim();
        if (val.startsWith('"') && val.endsWith('"')) val = val.slice(1, -1);
        if (val.startsWith("'") && val.endsWith("'")) val = val.slice(1, -1);
        
        if (key === 'DB_HOST') localConfig.host = val;
        if (key === 'DB_USER') localConfig.user = val;
        if (key === 'DB_PASS') localConfig.password = val;
        if (key === 'DB_NAME') localConfig.database = val;
      }
    });
  }
} catch (e) {
  console.warn('⚠️ Could not read .env.local file:', e.message);
}

const cloudConfig = {
  host: 'mysql-208d7ab6-ismaelfarah991-2d88.e.aivencloud.com',
  port: 20978,
  user: 'avnadmin',
  password: 'AVNS_iAFrDx7cNfE1usZHsxQ',
  database: 'ghazlan_net',
  ssl: { rejectUnauthorized: false }
};

const tablesToMigrate = [
  'users',
  'plans',
  'mikrotik_servers',
  'subscribers',
  'wallet_transactions',
  'bills',
  'conversations',
  'conversation_participants',
  'messages',
  'notifications',
  'payment_requests',
  'sales_log',
  'settings',
  'map_towers',
  'map_houses',
  'offline_payments',
  'support_tickets',
  'ticket_replies',
  'audit_logs'
];

async function migrate() {
  let localConn, cloudConn;
  try {
    console.log('🔌 Connecting to local MySQL...');
    localConn = await mysql.createConnection(localConfig);
    console.log('✅ Connected to local MySQL!');

    console.log('🔌 Connecting to cloud Aiven MySQL...');
    cloudConn = await mysql.createConnection(cloudConfig);
    console.log('✅ Connected to cloud Aiven MySQL!');

    // Disable foreign key checks on cloud DB during migration
    console.log('🔒 Disabling foreign key checks on cloud database...');
    await cloudConn.query('SET FOREIGN_KEY_CHECKS = 0');

    // Deleting existing demo data in cloud DB to prevent duplicates
    console.log('🗑️ Cleaning up existing/demo data in cloud database...');
    for (const table of [...tablesToMigrate].reverse()) {
      await cloudConn.query(`DELETE FROM \`${table}\``);
    }
    console.log('✅ Cloud database cleaned.');

    // Copying data table by table
    for (const table of tablesToMigrate) {
      console.log(`📦 Migrating table "${table}"...`);
      const [rows] = await localConn.query(`SELECT * FROM \`${table}\``);
      
      if (rows.length === 0) {
        console.log(`ℹ️ Table "${table}" is empty. Skipping.`);
        continue;
      }

      console.log(`📤 Found ${rows.length} rows. Writing to cloud...`);
      const columns = Object.keys(rows[0]);
      const placeholders = columns.map(() => '?').join(', ');
      const insertSql = `INSERT INTO \`${table}\` (${columns.map(c => `\`${c}\``).join(', ')}) VALUES (${placeholders})`;

      for (const row of rows) {
        const values = columns.map(col => row[col]);
        await cloudConn.execute(insertSql, values);
      }
      console.log(`✔️ Table "${table}" migrated successfully.`);
    }

    // Enable foreign key checks back
    console.log('🔓 Re-enabling foreign key checks...');
    await cloudConn.query('SET FOREIGN_KEY_CHECKS = 1');

    console.log('\n🎉 DATA MIGRATION COMPLETED SUCCESSFULLY!');
    console.log('All local data (users, subscribers, transactions, settings, etc.) has been copied to Aiven Cloud.');

  } catch (error) {
    console.error('❌ Migration failed:', error.message);
  } finally {
    if (localConn) await localConn.end();
    if (cloudConn) await cloudConn.end();
  }
}

migrate();
