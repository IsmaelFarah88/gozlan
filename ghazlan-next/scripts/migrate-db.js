const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

// Load environment variables from .env.local manually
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
        if (process.env[key] === undefined) {
          process.env[key] = val;
        }
      }
    });
    console.log('✅ Loaded environment variables from .env.local');
  }
} catch (e) {
  console.warn('⚠️ Could not read .env.local file:', e.message);
}

// Database Connection Configuration
const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT ? parseInt(process.env.DB_PORT, 10) : 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASS || '',
  database: process.env.DB_NAME || 'ghazlan_net',
  ssl: process.env.DB_SSL === 'true' || process.env.DB_SSL === 'required' ? { rejectUnauthorized: false } : undefined,
  charset: 'utf8mb4'
};

const tablesSchema = {
  map_towers: `
    CREATE TABLE map_towers (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(100) NOT NULL,
      lat DOUBLE NOT NULL,
      lng DOUBLE NOT NULL,
      status ENUM('active', 'inactive', 'maintenance') DEFAULT 'active',
      notes TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `,
  map_houses: `
    CREATE TABLE map_houses (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(100) NOT NULL,
      lat DOUBLE NOT NULL,
      lng DOUBLE NOT NULL,
      subscriber_id INT NULL,
      tower_id INT NULL,
      dish_model VARCHAR(100) DEFAULT NULL,
      signal_dbm INT DEFAULT NULL,
      status ENUM('active', 'inactive', 'maintenance') DEFAULT 'active',
      notes TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (subscriber_id) REFERENCES subscribers(id) ON DELETE SET NULL,
      FOREIGN KEY (tower_id) REFERENCES map_towers(id) ON DELETE SET NULL
    )
  `,
  offline_payments: `
    CREATE TABLE offline_payments (
      id INT AUTO_INCREMENT PRIMARY KEY,
      subscriber_id INT NOT NULL,
      amount DECIMAL(12,2) NOT NULL,
      receipt_image VARCHAR(500) DEFAULT NULL,
      status ENUM('pending', 'approved', 'rejected') DEFAULT 'pending',
      notes TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (subscriber_id) REFERENCES subscribers(id) ON DELETE CASCADE
    )
  `,
  support_tickets: `
    CREATE TABLE support_tickets (
      id INT AUTO_INCREMENT PRIMARY KEY,
      subscriber_id INT NOT NULL,
      title VARCHAR(255) NOT NULL,
      description TEXT NOT NULL,
      status ENUM('open', 'in_progress', 'resolved', 'closed') DEFAULT 'open',
      priority ENUM('low', 'medium', 'high') DEFAULT 'medium',
      assigned_employee_id INT DEFAULT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (subscriber_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (assigned_employee_id) REFERENCES users(id) ON DELETE SET NULL
    )
  `,
  ticket_replies: `
    CREATE TABLE ticket_replies (
      id INT AUTO_INCREMENT PRIMARY KEY,
      ticket_id INT NOT NULL,
      sender_id INT NOT NULL,
      message TEXT NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (ticket_id) REFERENCES support_tickets(id) ON DELETE CASCADE,
      FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `,
  payment_requests: `
    CREATE TABLE payment_requests (
      id INT AUTO_INCREMENT PRIMARY KEY,
      subscriber_id INT,
      subscriber_name VARCHAR(100),
      amount DECIMAL(12,2) NOT NULL,
      agent_id INT NOT NULL,
      agent_name VARCHAR(100),
      status ENUM('pending', 'approved', 'rejected') DEFAULT 'pending',
      bill_id INT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (agent_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `,
  sales_log: `
    CREATE TABLE sales_log (
      id INT AUTO_INCREMENT PRIMARY KEY,
      subscriber_id INT NOT NULL,
      bill_id INT,
      subscriber_name VARCHAR(100),
      subscriber_username VARCHAR(50),
      plan_name VARCHAR(20),
      plan_price DECIMAL(12,2),
      amount_paid DECIMAL(12,2) NOT NULL,
      remaining_debt DECIMAL(12,2) DEFAULT 0,
      renewal_date DATE NOT NULL,
      paid_by INT,
      payment_method VARCHAR(20) DEFAULT 'wallet',
      FOREIGN KEY (subscriber_id) REFERENCES subscribers(id) ON DELETE CASCADE,
      FOREIGN KEY (paid_by) REFERENCES users(id) ON DELETE SET NULL
    )
  `,
  audit_logs: `
    CREATE TABLE audit_logs (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT,
      username VARCHAR(50) DEFAULT NULL,
      action VARCHAR(50),
      details TEXT,
      ip_address VARCHAR(45),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
    )
  `
};

const columnsToVerify = [
  // subscribers table
  { table: 'subscribers', column: 'is_run_net', definition: 'TINYINT(1) DEFAULT 0' },
  { table: 'subscribers', column: 'national_id_front', definition: 'VARCHAR(500) DEFAULT NULL' },
  { table: 'subscribers', column: 'national_id_back', definition: 'VARCHAR(500) DEFAULT NULL' },

  // users table
  { table: 'users', column: 'credit_limit', definition: 'DECIMAL(12,2) DEFAULT 0.00' },
  { table: 'users', column: 'commission_rate', definition: 'DECIMAL(5,2) DEFAULT 0.00' },
  { table: 'users', column: 'parent_agent_id', definition: 'INT DEFAULT NULL, ADD FOREIGN KEY (parent_agent_id) REFERENCES users(id) ON DELETE SET NULL' },

  // settings table
  { table: 'settings', column: 'landing_settings', definition: 'LONGTEXT DEFAULT NULL' },
  { table: 'settings', column: 'broadcast_title', definition: "VARCHAR(255) DEFAULT ''" },
  { table: 'settings', column: 'broadcast_message', definition: 'TEXT DEFAULT NULL' },
  { table: 'settings', column: 'broadcast_active', definition: 'TINYINT(1) DEFAULT 0' },
  { table: 'settings', column: 'broadcast_target', definition: "VARCHAR(50) DEFAULT 'all'" },

  // audit_logs table
  { table: 'audit_logs', column: 'username', definition: 'VARCHAR(50) DEFAULT NULL' },

  // wallet_transactions table
  { table: 'wallet_transactions', column: 'created_by', definition: 'INT DEFAULT NULL, ADD FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL' },
  { table: 'wallet_transactions', column: 'payment_method', definition: "ENUM('cash', 'debt', 'bank_transfer') DEFAULT 'cash'" }
];

async function migrate() {
  let connection;
  try {
    console.log(`📡 Connecting to MySQL database "${dbConfig.database}" at "${dbConfig.host}"...`);
    connection = await mysql.createConnection(dbConfig);
    console.log('🔗 Connected successfully!');

    // 1. Check and create tables
    for (const [tableName, createSql] of Object.entries(tablesSchema)) {
      const [rows] = await connection.query(`SHOW TABLES LIKE ?`, [tableName]);
      if (rows.length === 0) {
        console.log(`➕ Table "${tableName}" is missing. Creating it...`);
        await connection.query(createSql);
        console.log(`✔️ Created Table "${tableName}" successfully.`);
      } else {
        console.log(`✔️ Table "${tableName}" already exists.`);
      }
    }

    // 2. Check and add columns
    for (const col of columnsToVerify) {
      // First verify if the table exists (in case it wasn't defined in tablesSchema but is in database.sql)
      const [tableCheck] = await connection.query(`SHOW TABLES LIKE ?`, [col.table]);
      if (tableCheck.length === 0) {
        console.warn(`⚠️ Table "${col.table}" does not exist, skipping column "${col.column}".`);
        continue;
      }

      // Check if column exists
      const [colCheck] = await connection.query(
        `SHOW COLUMNS FROM \`${col.table}\` LIKE ?`,
        [col.column]
      );

      if (colCheck.length === 0) {
        console.log(`➕ Adding column "${col.column}" to table "${col.table}"...`);
        try {
          await connection.query(
            `ALTER TABLE \`${col.table}\` ADD COLUMN \`${col.column}\` ${col.definition}`
          );
          console.log(`✔️ Column "${col.column}" added to "${col.table}" successfully.`);
        } catch (colErr) {
          console.error(`❌ Failed to add column "${col.column}" to "${col.table}":`, colErr.message);
        }
      } else {
        console.log(`✔️ Column "${col.column}" already exists in table "${col.table}".`);
      }
    }

    console.log('\n🎉 Database Schema Migration Completed Successfully! No data was deleted.');
  } catch (error) {
    console.error('❌ Migration failed with error:', error);
  } finally {
    if (connection) {
      await connection.end();
      console.log('📡 Database connection closed.');
    }
  }
}

migrate();
