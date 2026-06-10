const mysql = require('mysql2/promise');
require('dotenv').config({ path: '.env.local' });
if (!process.env.DATABASE_URL) {
  require('dotenv').config({ path: '.env' });
}

// Extract parameters from DATABASE_URL
// Format: mysql://user:password@host:port/database
const dbUrl = process.env.DATABASE_URL || 'mysql://root:password@localhost:3306/ghazlan_net';

async function testQueries() {
  console.log('Connecting to database using URL:', dbUrl);
  let connection;
  try {
    connection = await mysql.createConnection(dbUrl);
    console.log('Successfully connected to DB.');

    // 1. Total agents balance
    const [agentsBalance] = await connection.query("SELECT SUM(wallet_balance) as total FROM users WHERE role = 'agent'");
    console.log('Query 1 (agents balance) OK:', agentsBalance);

    // 2. Total subscribers debt
    const [subscribersDebt] = await connection.query("SELECT SUM(remaining_debt) as total FROM subscribers");
    console.log('Query 2 (subscribers debt) OK:', subscribersDebt);

    // 3. Sales today
    const [salesToday] = await connection.query("SELECT SUM(amount_paid) as total FROM sales_log WHERE renewal_date = CURDATE()");
    console.log('Query 3 (sales today) OK:', salesToday);

    // 4. Sales this month
    const [salesMonth] = await connection.query("SELECT SUM(amount_paid) as total FROM sales_log WHERE MONTH(renewal_date) = MONTH(CURDATE()) AND YEAR(renewal_date) = YEAR(CURDATE())");
    console.log('Query 4 (sales month) OK:', salesMonth);

    // 5. Payment requests
    const [prResult] = await connection.query("SELECT COUNT(*) as count FROM payment_requests WHERE status = 'pending'");
    console.log('Query 5 (payment requests) OK:', prResult);

    // 6. Offline payments
    const [opResult] = await connection.query("SELECT COUNT(*) as count FROM offline_payments WHERE status = 'pending'");
    console.log('Query 6 (offline payments) OK:', opResult);

    // 7. Subscribers count
    const [subCounts] = await connection.query("SELECT COUNT(*) as total, SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) as active FROM subscribers");
    console.log('Query 7 (subscribers count) OK:', subCounts);

    console.log('All queries passed successfully!');
  } catch (error) {
    console.error('Database query test failed:', error);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

testQueries();
