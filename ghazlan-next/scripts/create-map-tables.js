const mysql = require('mysql2/promise');

async function main() {
  console.log('🔄 Connecting to database to create map tables...');
  const connection = await mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'ghazlan_net'
  });

  try {
    console.log('🏗️ Creating map_towers table...');
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS map_towers (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        lat DOUBLE NOT NULL,
        lng DOUBLE NOT NULL,
        status ENUM('active', 'inactive', 'maintenance') DEFAULT 'active',
        notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    console.log('🏗️ Creating map_houses table...');
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS map_houses (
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
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    console.log('✅ Map tables created successfully!');
  } catch (error) {
    console.error('❌ Error creating tables:', error);
    process.exit(1);
  } finally {
    await connection.end();
  }
}

main();
