const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');

async function seed() {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASS || '',
    multipleStatements: true,
  });

  // Create database
  await conn.query(`CREATE DATABASE IF NOT EXISTS ghazlan_net CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
  await conn.query(`USE ghazlan_net`);

  // Drop existing tables with foreign key checks disabled
  await conn.query('SET FOREIGN_KEY_CHECKS = 0');
  await conn.query(`
    DROP TABLE IF EXISTS messages, conversation_participants, conversations, notifications,
    sales_log, wallet_transactions, bills, subscribers, users, settings, mikrotik_servers, plans
  `);
  await conn.query('SET FOREIGN_KEY_CHECKS = 1');

  // Create tables
  await conn.query(`
    CREATE TABLE users (
      id INT AUTO_INCREMENT PRIMARY KEY,
      username VARCHAR(50) NOT NULL UNIQUE,
      password VARCHAR(255) NOT NULL,
      full_name VARCHAR(100) NOT NULL,
      role ENUM('admin', 'employee', 'agent', 'subscriber') NOT NULL DEFAULT 'subscriber',
      phone VARCHAR(20),
      email VARCHAR(100),
      wallet_balance DECIMAL(12,2) DEFAULT 0.00,
      is_active BOOLEAN DEFAULT TRUE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )
  `);

  await conn.query(`
    CREATE TABLE mikrotik_servers (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(100) NOT NULL,
      host VARCHAR(100) NOT NULL DEFAULT '192.168.1.30',
      port INT DEFAULT 8728,
      username VARCHAR(50) NOT NULL DEFAULT 'admin',
      password VARCHAR(100) DEFAULT '',
      type ENUM('pppoe','hotspot','both') NOT NULL DEFAULT 'both',
      location VARCHAR(100) DEFAULT '',
      notes TEXT,
      is_active BOOLEAN DEFAULT TRUE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )
  `);

  await conn.query(`
    CREATE TABLE plans (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(50) NOT NULL UNIQUE,
      price DECIMAL(12,2) NOT NULL,
      speed_limit VARCHAR(50),
      mikrotik_profile VARCHAR(50) NOT NULL,
      is_active BOOLEAN DEFAULT TRUE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await conn.query(`
      CREATE TABLE subscribers (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT,
        mikrotik_server_id INT DEFAULT NULL,
        plan_id INT DEFAULT NULL,
        username VARCHAR(50) NOT NULL UNIQUE,
        password VARCHAR(255) NOT NULL,
        fullname VARCHAR(100),
        phone VARCHAR(20),
        national_id VARCHAR(50),
        birth_date DATE,
        expiry_date DATE,
        plan_name VARCHAR(20),
        price INT,
        status ENUM('active', 'expired') DEFAULT 'active',
        connection_type ENUM('pppoe', 'hotspot') DEFAULT 'pppoe',
        remaining_debt DECIMAL(12,2) DEFAULT 0.00,
        notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
        FOREIGN KEY (mikrotik_server_id) REFERENCES mikrotik_servers(id) ON DELETE SET NULL,
        FOREIGN KEY (plan_id) REFERENCES plans(id) ON DELETE SET NULL
      )
  `);

  await conn.query(`
    CREATE TABLE wallet_transactions (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NOT NULL,
      type ENUM('credit', 'debit') NOT NULL,
      amount DECIMAL(12,2) NOT NULL,
      balance_before DECIMAL(12,2) DEFAULT 0.00,
      balance_after DECIMAL(12,2) DEFAULT 0.00,
      description VARCHAR(255),
      reference_type VARCHAR(50),
      reference_id INT,
      created_by INT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  await conn.query(`
    CREATE TABLE bills (
      id INT AUTO_INCREMENT PRIMARY KEY,
      subscriber_id INT NOT NULL,
      amount DECIMAL(12,2) NOT NULL,
      amount_paid DECIMAL(12,2) DEFAULT 0.00,
      status ENUM('pending', 'paid', 'cancelled') DEFAULT 'pending',
      due_date DATE,
      paid_at TIMESTAMP NULL,
      paid_by INT,
      paid_from ENUM('wallet', 'cash') DEFAULT 'wallet',
      notes TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (subscriber_id) REFERENCES subscribers(id) ON DELETE CASCADE,
      FOREIGN KEY (paid_by) REFERENCES users(id) ON DELETE SET NULL
    )
  `);

  await conn.query(`
    CREATE TABLE conversations (
      id INT AUTO_INCREMENT PRIMARY KEY,
      title VARCHAR(255),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await conn.query(`
    CREATE TABLE conversation_participants (
      id INT AUTO_INCREMENT PRIMARY KEY,
      conversation_id INT NOT NULL,
      user_id INT NOT NULL,
      FOREIGN KEY (conversation_id) REFERENCES conversations(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      UNIQUE KEY unique_participant (conversation_id, user_id)
    )
  `);

  await conn.query(`
    CREATE TABLE messages (
      id INT AUTO_INCREMENT PRIMARY KEY,
      conversation_id INT NOT NULL,
      sender_id INT NOT NULL,
      message TEXT,
      file_url VARCHAR(500),
      is_read BOOLEAN DEFAULT FALSE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (conversation_id) REFERENCES conversations(id) ON DELETE CASCADE,
      FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  await conn.query(`
    CREATE TABLE notifications (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT,
      type VARCHAR(50) DEFAULT 'info',
      title VARCHAR(255),
      message TEXT,
      is_read BOOLEAN DEFAULT FALSE,
      link VARCHAR(500),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  await conn.query(`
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
  `);

  await conn.query(`
      CREATE TABLE settings (
        id INT AUTO_INCREMENT PRIMARY KEY,
        admin_phone VARCHAR(20) DEFAULT '',
        plan_2m_price INT DEFAULT 15000,
        plan_4m_price INT DEFAULT 20000,
        plan_6m_price INT DEFAULT 25000,
        plan_8m_price INT DEFAULT 30000,
        plan_16m_price INT DEFAULT 50000,
        plan_24m_price INT DEFAULT 70000,
        plan_30m_price INT DEFAULT 30000,
        plan_60m_price INT DEFAULT 50000,
        plan_120m_price INT DEFAULT 80000,
        mikrotik_host VARCHAR(100) DEFAULT '192.168.1.121',
        mikrotik_user VARCHAR(50) DEFAULT 'admin',
        mikrotik_pass VARCHAR(50) DEFAULT '123456',
        mikrotik_port INT DEFAULT 8728
      )
  `);

  // Insert demo MikroTik servers
  await conn.execute(
    `INSERT INTO mikrotik_servers (name, host, port, username, password, type, location, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    ['السيرفر الرئيسي', '192.168.1.108', 8728, 'admin', '123456', 'both', 'المكتب الرئيسي', 'سيرفر الـ PPPoE الرئيسي']
  );
  await conn.execute(
    `INSERT INTO mikrotik_servers (name, host, port, username, password, type, location, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    ['سيرفر الهوت سبوت', '192.168.1.102', 8728, 'admin', '123456', 'hotspot', 'الفرع', 'سيرفر الهوت سبوت فقط']
  );

  // Hash passwords
  const adminPass = await bcrypt.hash('admin123', 10);
  const empPass = await bcrypt.hash('employee123', 10);
  const agentPass = await bcrypt.hash('agent123', 10);
  const subPass = await bcrypt.hash('sub123', 10);

  // Insert default plans
  await conn.execute(
    `INSERT INTO plans (name, price, speed_limit, mikrotik_profile, is_active) VALUES
     ('2M', 15000, '2M', '2M', 1),
     ('4M', 20000, '4M', '4M', 1),
     ('6M', 25000, '6M', '6M', 1),
     ('8M', 30000, '8M', '8M', 1),
     ('16M', 50000, '16M', '16M', 1),
     ('24M', 70000, '24M', '24M', 1)`
  );

  const [dbPlans] = await conn.execute('SELECT id, name FROM plans');
  const planMap = {};
  dbPlans.forEach(p => {
    planMap[p.name] = p.id;
  });

  // Insert users
  await conn.execute(
    'INSERT INTO users (username, password, full_name, role, phone, wallet_balance) VALUES (?, ?, ?, ?, ?, ?)',
    ['admin', adminPass, 'المدير أمجد', 'admin', '0966655202', 100000.00]
  );

  await conn.execute(
    'INSERT INTO users (username, password, full_name, role, phone, wallet_balance) VALUES (?, ?, ?, ?, ?, ?)',
    ['employee1', empPass, 'أحمد الموظف', 'employee', '0912345678', 500000.00]
  );

  await conn.execute(
    'INSERT INTO users (username, password, full_name, role, phone, wallet_balance) VALUES (?, ?, ?, ?, ?, ?)',
    ['agent1', agentPass, 'خليل الوكيل', 'agent', '0923456789', 500000.00]
  );

  // Insert subscribers + matching user accounts
  const subs = [
    { username: 'sub1', pass: subPass, name: 'محمود علي', phone: '0934567890', plan: '6M', price: 25000, expiry: '2026-06-15' },
    { username: 'sub2', pass: subPass, name: 'سامر حسن', phone: '0945678901', plan: '16M', price: 50000, expiry: '2026-07-01' },
    { username: 'sub3', pass: subPass, name: 'نور الدين', phone: '0956789012', plan: '6M', price: 25000, expiry: '2026-04-20' },
    { username: 'sub4', pass: subPass, name: 'عبد الله', phone: '0967890123', plan: '24M', price: 70000, expiry: '2026-05-30' },
    { username: 'sub5', pass: subPass, name: 'محمد خالد', phone: '0978901234', plan: '4M', price: 20000, expiry: '2026-03-10' },
  ];

  for (const s of subs) {
    const subUserPass = await bcrypt.hash('sub123', 10);
    await conn.execute(
      'INSERT INTO users (username, password, full_name, role, phone, wallet_balance) VALUES (?, ?, ?, ?, ?, ?)',
      [s.username, subUserPass, s.name, 'subscriber', s.phone, 0]
    );

    const [userResult] = await conn.execute('SELECT LAST_INSERT_ID() as id');
    const userId = userResult[0].id;
    const planId = planMap[s.plan] || null;

    await conn.execute(
      `INSERT INTO subscribers (user_id, username, password, fullname, phone, national_id, birth_date, expiry_date, plan_name, price, status, plan_id, connection_type)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pppoe')`,
      [userId, s.username, 'sub123', s.name, s.phone, `${1000000000 + Math.floor(Math.random() * 9000000000)}`, '1990-01-01', s.expiry, s.plan, s.price, s.expiry > '2026-05-12' ? 'active' : 'expired', planId]
    );
  }

  // Insert default settings
  await conn.execute(
    `INSERT INTO settings (id, admin_phone, plan_2m_price, plan_4m_price, plan_6m_price, plan_8m_price, plan_16m_price, plan_24m_price, plan_30m_price, plan_60m_price, plan_120m_price, mikrotik_host, mikrotik_user, mikrotik_pass, mikrotik_port)
     VALUES (1, '0966655202', 15000, 20000, 25000, 30000, 50000, 70000, 30000, 50000, 80000, '192.168.1.121', 'admin', '123456', 8728)`
  );

  // Create a sample conversation
  await conn.execute('INSERT INTO conversations (title) VALUES (?)', ['ترحيب بالفريق']);
  const [convResult] = await conn.execute('SELECT LAST_INSERT_ID() as id');
  const convId = convResult[0].id;

  await conn.execute('INSERT INTO conversation_participants (conversation_id, user_id) VALUES (?, (SELECT id FROM users WHERE username = ?))', [convId, 'admin']);
  await conn.execute('INSERT INTO conversation_participants (conversation_id, user_id) VALUES (?, (SELECT id FROM users WHERE username = ?))', [convId, 'employee1']);
  await conn.execute('INSERT INTO conversation_participants (conversation_id, user_id) VALUES (?, (SELECT id FROM users WHERE username = ?))', [convId, 'agent1']);

  await conn.execute(
    'INSERT INTO messages (conversation_id, sender_id, message) VALUES (?, (SELECT id FROM users WHERE username = ?), ?)',
    [convId, 'admin', 'مرحباً بالجميع في نظام غزلان نت الجديد 🦌']
  );

  console.log('✅ Database seeded successfully!');
  console.log('');
  console.log('👤 Users for testing:');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('  Admin:     admin / admin123');
  console.log('  Employee:  employee1 / employee123');
  console.log('  Agent:     agent1 / agent123');
  console.log('  Subscriber: sub1 / sub123');
  console.log('  Subscriber: sub2 / sub123');
  console.log('  etc. (sub1-sub5 / sub123)');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━');

  await conn.end();
}

seed().catch(err => {
  console.error('❌ Seed failed:', err.message);
  process.exit(1);
});
