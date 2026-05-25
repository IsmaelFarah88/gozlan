const mysql = require('mysql2/promise');
async function main() {
  const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASS || '',
    database: process.env.DB_NAME || 'ghazlan_net',
  });
  try {
    const [subs] = await pool.execute('DELETE FROM subscribers');
    console.log('subscribers deleted:', subs.affectedRows);
    const [users] = await pool.execute("DELETE FROM users WHERE role = 'subscriber'");
    console.log('subscriber users deleted:', users.affectedRows);
  } finally {
    await pool.end();
  }
}
main().catch(e => console.error(e.message));
