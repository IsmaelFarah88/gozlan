const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

// Load env
function loadEnv() {
  const envPaths = ['.env', '.env.local'];
  const env = {};
  for (const p of envPaths) {
    const fullPath = path.join(process.cwd(), p);
    if (fs.existsSync(fullPath)) {
      const content = fs.readFileSync(fullPath, 'utf8');
      content.split('\n').forEach(line => {
        const trimmed = line.trim();
        if (trimmed && !trimmed.startsWith('#') && trimmed.includes('=')) {
          const parts = trimmed.split('=');
          const key = parts[0].trim();
          const value = parts.slice(1).join('=').trim().replace(/^['"]|['"]$/g, '');
          env[key] = value;
        }
      });
    }
  }
  return env;
}

// Recursively find ts/tsx/js files
function getFiles(dir, files_ = []) {
  const files = fs.readdirSync(dir);
  for (const i in files) {
    const name = path.join(dir, files[i]);
    if (name.includes('node_modules') || name.includes('.next') || name.includes('.git')) {
      continue;
    }
    if (fs.statSync(name).isDirectory()) {
      getFiles(name, files_);
    } else {
      if (name.endsWith('.ts') || name.endsWith('.tsx') || name.endsWith('.js') || name.endsWith('.mjs')) {
        files_.push(name);
      }
    }
  }
  return files_;
}

// Clean and mock placeholders for EXPLAIN
function cleanQueryForExplain(sql) {
  let cleaned = sql
    .replace(/\r?\n/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  // Replace NextJS templates like ${table} or ${conditions}
  cleaned = cleaned.replace(/\$\{[^}]+\}/g, '1');

  // Replace query parameters (?) with 1
  let paramIndex = 0;
  while (cleaned.includes('?')) {
    cleaned = cleaned.replace('?', "'1'");
  }

  // If it's a multi-statement query, take the first DML/Select one
  if (cleaned.includes(';')) {
    cleaned = cleaned.split(';')[0];
  }

  return cleaned;
}

async function run() {
  const env = loadEnv();
  const dbHost = env.DB_HOST || '127.0.0.1';
  const dbUser = env.DB_USER || 'root';
  const dbPass = env.DB_PASS || '';
  const dbName = env.DB_NAME || 'ghazlan_net';

  console.log(`🔌 Connecting to MySQL database ${dbName}...`);
  const conn = await mysql.createConnection({
    host: dbHost,
    user: dbUser,
    password: dbPass,
    database: dbName
  });

  console.log('🔍 Scanning src directory for SQL queries...');
  const files = getFiles(path.join(process.cwd(), 'src'));
  console.log(`Found ${files.length} source files to inspect.`);

  const queryRegex = /(?:SELECT|INSERT\s+INTO|UPDATE|DELETE\s+FROM|REPLACE\s+INTO)\s+[^'";`]+?(?:['";`]|$)/gi;
  // Let's also look for multiline SQL strings
  const stringRegex = /['"`](SELECT\s[\s\S]+?|INSERT\s+INTO\s[\s\S]+?|UPDATE\s[\s\S]+?|DELETE\s+FROM\s[\s\S]+?)['"`]/gi;

  let checksCount = 0;
  let errorsCount = 0;

  for (const file of files) {
    const content = fs.readFileSync(file, 'utf8');
    let match;

    // Use string-based regex first
    while ((match = stringRegex.exec(content)) !== null) {
      const rawQuery = match[1].trim();
      
      // Skip very short mock strings
      if (rawQuery.length < 15) continue;

      const cleaned = cleanQueryForExplain(rawQuery);
      
      // Skip if it contains syntax template variables that we can't mock easily
      if (cleaned.includes('SET ?') || cleaned.includes('VALUES ?')) {
        continue;
      }

      checksCount++;
      try {
        // Run EXPLAIN to validate syntax and table/column existence
        await conn.query(`EXPLAIN ${cleaned}`);
      } catch (err) {
        // Ignore general syntax errors from mock replacements, focus on ER_BAD_FIELD_ERROR / ER_NO_SUCH_TABLE
        if (err.code === 'ER_BAD_FIELD_ERROR' || err.code === 'ER_NO_SUCH_TABLE') {
          console.error(`\n❌ Error in ${path.relative(process.cwd(), file)}:`);
          console.error(`   Query: "${rawQuery.substring(0, 100)}..."`);
          console.error(`   Message: ${err.sqlMessage}`);
          errorsCount++;
        }
      }
    }
  }

  await conn.end();
  console.log('\n=============================================');
  console.log(`📊 Scan completed. Total queries checked: ${checksCount}`);
  console.log(`❌ Critical database schema errors found: ${errorsCount}`);
  console.log('=============================================');
  
  if (errorsCount > 0) {
    process.exit(1);
  } else {
    console.log('🎉 No schema synchronization issues detected!');
  }
}

run().catch(console.error);
