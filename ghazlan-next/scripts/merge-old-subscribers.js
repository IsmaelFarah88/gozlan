const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');

function parseSqlRow(rowStr) {
  let str = rowStr.trim();
  if (str.startsWith('(')) str = str.substring(1);
  if (str.endsWith(';')) str = str.substring(0, str.length - 1);
  if (str.endsWith(',')) str = str.substring(0, str.length - 1);
  if (str.endsWith(')')) str = str.substring(0, str.length - 1);

  const values = [];
  let current = '';
  let inQuotes = false;
  let quoteChar = '';
  let escaped = false;

  for (let i = 0; i < str.length; i++) {
    const char = str[i];
    if (escaped) {
      current += char;
      escaped = false;
    } else if (char === '\\') {
      escaped = true;
    } else if (char === "'" || char === '"') {
      if (inQuotes) {
        if (char === quoteChar) {
          inQuotes = false;
        } else {
          current += char;
        }
      } else {
        inQuotes = true;
        quoteChar = char;
      }
    } else if (char === ',' && !inQuotes) {
      values.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }
  values.push(current.trim());
  return values;
}

async function main() {
  console.log('🔄 Loading database config from .env.local...');
  const envPath = path.join(__dirname, '..', '.env.local');
  const env = {};
  if (fs.existsSync(envPath)) {
    const content = fs.readFileSync(envPath, 'utf8');
    content.split('\n').forEach(line => {
      const parts = line.split('=');
      if (parts.length >= 2) {
        const key = parts[0].trim();
        const val = parts.slice(1).join('=').trim();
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

  console.log(`📡 Connecting to database ${dbConfig.database}...`);
  const conn = await mysql.createConnection(dbConfig);

  console.log('🔄 Reading public/subscribers.sql...');
  const sqlPath = path.join(__dirname, '..', 'public', 'subscribers.sql');
  if (!fs.existsSync(sqlPath)) {
    console.error('❌ Error: public/subscribers.sql not found.');
    process.exit(1);
  }

  const content = fs.readFileSync(sqlPath, 'utf8');
  const lines = content.split('\n');
  const extracted = [];

  let inInsert = false;

  for (let line of lines) {
    line = line.trim();
    if (line.startsWith('INSERT INTO `subscribers`')) {
      inInsert = true;
      continue;
    }
    
    if (inInsert) {
      if (line.startsWith('(')) {
        const parsed = parseSqlRow(line);
        if (parsed.length >= 11) {
          extracted.push(parsed);
        }
      }
      if (line.endsWith(';')) {
        inInsert = false;
      }
    }
  }

  console.log(`📊 Parsed ${extracted.length} records from SQL dump.`);
  let updatedCount = 0;
  let insertedCount = 0;
  let skippedCount = 0;

  const todayStr = new Date().toISOString().split('T')[0];
  const today = new Date(todayStr);

  for (const parsed of extracted) {
    const username = parsed[1];
    const fullname = parsed[2] === 'NULL' ? '' : parsed[2].trim();
    const phone = parsed[3] === 'NULL' ? '' : parsed[3].trim();
    const password = parsed[4] === 'NULL' ? username : parsed[4].trim();
    const priceVal = parsed[6] === 'NULL' ? 0 : parseInt(parsed[6]);
    const expiryDateVal = parsed[9] === 'NULL' || parsed[9] === '0000-00-00' ? null : parsed[9];
    const planNameVal = parsed[10] === 'NULL' ? '' : parsed[10].trim();
    const nationalIdVal = parsed[20] === 'NULL' ? null : parsed[20].trim();
    const birthDateVal = parsed[21] === 'NULL' || parsed[21] === '0000-00-00' ? null : parsed[21];

    if (!username) {
      skippedCount++;
      continue;
    }

    // Determine status
    let status = 'active';
    if (expiryDateVal) {
      const expDate = new Date(expiryDateVal);
      if (expDate < today) {
        status = 'expired';
      }
    }

    // Check if subscriber already exists
    const [existing] = await conn.execute(
      'SELECT id, user_id, fullname, phone, national_id, birth_date, expiry_date FROM subscribers WHERE username = ?',
      [username]
    );

    if (existing.length > 0) {
      // User exists -> Smart Update
      const sub = existing[0];
      
      const newExpiryDate = expiryDateVal || sub.expiry_date;
      const newFullname = sub.fullname && sub.fullname !== username ? sub.fullname : (fullname || sub.fullname);
      const newPhone = sub.phone ? sub.phone : (phone || sub.phone);
      const newNationalId = sub.national_id ? sub.national_id : (nationalIdVal || sub.national_id);
      const newBirthDate = sub.birth_date && sub.birth_date !== '0000-00-00' ? sub.birth_date : (birthDateVal || sub.birth_date);
      
      let newStatus = status;
      if (newExpiryDate) {
        const expDate = new Date(newExpiryDate);
        if (expDate >= today) {
          newStatus = 'active';
        } else {
          newStatus = 'expired';
        }
      }

      await conn.execute(
        `UPDATE subscribers 
         SET expiry_date = ?, fullname = ?, phone = ?, national_id = ?, birth_date = ?, status = ? 
         WHERE id = ?`,
        [newExpiryDate, newFullname, newPhone, newNationalId, newBirthDate, newStatus, sub.id]
      );

      // Also update the full name in the users table
      if (sub.user_id) {
        await conn.execute(
          'UPDATE users SET full_name = ?, phone = ? WHERE id = ?',
          [newFullname, newPhone, sub.user_id]
        );
      }

      updatedCount++;
    } else {
      // User does not exist -> Create User and Subscriber
      const hashedPassword = await bcrypt.hash(password, 10);
      
      // 1. Create record in users table
      const [userResult] = await conn.execute(
        'INSERT INTO users (username, password, full_name, role, phone, is_active) VALUES (?, ?, ?, ?, ?, ?)',
        [username, hashedPassword, fullname || username, 'subscriber', phone, true]
      );
      const userId = userResult.insertId;

      // 2. Lookup matching plan_id
      let planId = null;
      if (planNameVal) {
        const [plans] = await conn.execute('SELECT id FROM plans WHERE name = ?', [planNameVal]);
        if (plans.length > 0) {
          planId = plans[0].id;
        }
      }

      // 3. Determine connection type
      const isHotspot = /^\d+$/.test(username) && username.length <= 10;
      const connectionType = isHotspot ? 'hotspot' : 'pppoe';

      // 4. Insert into subscribers table
      await conn.execute(
        `INSERT INTO subscribers (user_id, username, password, fullname, phone, national_id, birth_date, plan_name, price, expiry_date, status, plan_id, connection_type) 
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          userId,
          username,
          password,
          fullname || username,
          phone,
          nationalIdVal,
          birthDateVal,
          planNameVal,
          priceVal,
          expiryDateVal,
          status,
          planId,
          connectionType
        ]
      );

      insertedCount++;
    }
  }

  await conn.end();
  console.log(`\n🎉 Merge Completed Successfully!`);
  console.log(`  - Updated existing subscribers: ${updatedCount}`);
  console.log(`  - Inserted new subscribers:    ${insertedCount}`);
  console.log(`  - Skipped/Invalid records:     ${skippedCount}`);
}

main().catch(err => {
  console.error('❌ Error executing merge script:', err);
  process.exit(1);
});
