const fs = require('fs');
const path = require('path');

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
        if (parsed.length >= 10) {
          extracted.push(parsed);
        }
      }
      if (line.endsWith(';')) {
        inInsert = false;
      }
    }
  }

  console.log(`📊 Parsed ${extracted.length} records from SQL dump.`);

  const todayStr = new Date().toISOString().split('T')[0];
  const today = new Date(todayStr);
  const sqlUpdates = [];

  // Header of the generated SQL script
  sqlUpdates.push('-- Ghazlan Net - Expiry Dates Update Script');
  sqlUpdates.push(`-- Generated on: ${new Date().toISOString()}`);
  sqlUpdates.push('-- Use this script to update only expiry_date and status of existing subscribers by username');
  sqlUpdates.push('USE ghazlan_net;\n');

  for (const parsed of extracted) {
    const username = parsed[1];
    const expiryDateVal = parsed[9] === 'NULL' || parsed[9] === '0000-00-00' ? null : parsed[9];

    if (!username || !expiryDateVal) {
      continue;
    }

    // Determine status
    const expDate = new Date(expiryDateVal);
    const status = expDate >= today ? 'active' : 'expired';

    // Construct SQL Update statement
    // Escape single quotes in username just in case
    const safeUsername = username.replace(/'/g, "\\'");
    sqlUpdates.push(`UPDATE subscribers SET expiry_date = '${expiryDateVal}', status = '${status}' WHERE username = '${safeUsername}';`);
  }

  const outputSqlPath = path.join(__dirname, '..', 'public', 'update_expiry_dates.sql');
  fs.writeFileSync(outputSqlPath, sqlUpdates.join('\n'), 'utf8');
  
  console.log(`\n🎉 SQL Update script generated successfully!`);
  console.log(`📁 File saved to: ${outputSqlPath}`);
  console.log(`📝 Total update statements generated: ${sqlUpdates.length - 4}`); // subtract header lines
}

main().catch(err => {
  console.error('❌ Error executing generation script:', err);
  process.exit(1);
});
