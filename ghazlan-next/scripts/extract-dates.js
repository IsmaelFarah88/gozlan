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
          const username = parsed[1];
          const fullname = parsed[2];
          const expiryDate = parsed[9];
          const phone = parsed[3] === 'NULL' ? '' : parsed[3];
          const plan = parsed[10] === 'NULL' ? '' : parsed[10];

          extracted.push({
            username: username,
            fullname: fullname,
            phone: phone,
            plan: plan,
            expiry_date: expiryDate === 'NULL' ? '' : expiryDate
          });
        }
      }
      
      if (line.endsWith(';')) {
        inInsert = false;
      }
    }
  }

  console.log(`📊 Extracted ${extracted.length} subscriber records.`);

  // Write CSV
  const csvHeaders = 'Username,Full Name,Phone,Plan,Expiry Date\n';
  const csvRows = extracted.map(rec => {
    // Escape values containing commas or quotes
    const escapeCsvVal = (val) => {
      if (!val) return '';
      let escaped = val.replace(/"/g, '""');
      if (escaped.includes(',') || escaped.includes('\n') || escaped.includes('"')) {
        escaped = `"${escaped}"`;
      }
      return escaped;
    };
    return `${escapeCsvVal(rec.username)},${escapeCsvVal(rec.fullname)},${escapeCsvVal(rec.phone)},${escapeCsvVal(rec.plan)},${escapeCsvVal(rec.expiry_date)}`;
  }).join('\n');

  const csvPath = path.join(__dirname, '..', 'public', 'subscriber_dates.csv');
  fs.writeFileSync(csvPath, csvHeaders + csvRows, 'utf8');
  console.log(`✅ CSV file written successfully to: ${csvPath}`);

  // Write JSON
  const jsonPath = path.join(__dirname, '..', 'public', 'subscriber_dates.json');
  fs.writeFileSync(jsonPath, JSON.stringify(extracted, null, 2), 'utf8');
  console.log(`✅ JSON file written successfully to: ${jsonPath}`);

  // Generate a simple downloadable HTML page for convenience
  const htmlPath = path.join(__dirname, '..', 'public', 'subscriber_dates.html');
  const htmlContent = `
<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8">
  <title>تواريخ انتهاء المشتركين القدامى</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; background: #0c0c0c; color: #fff; padding: 30px; }
    h1 { color: #d4af37; text-align: center; }
    .btn { display: inline-block; padding: 10px 20px; background: #d4af37; color: #000; text-decoration: none; border-radius: 8px; font-weight: bold; margin: 10px; }
    table { width: 100%; border-collapse: collapse; margin-top: 20px; background: #141414; border: 1px solid #333; }
    th, td { padding: 12px; border: 1px solid #333; text-align: right; }
    th { background: #d4af37; color: #000; }
    tr:nth-child(even) { background: #1a1a1a; }
  </style>
</head>
<body>
  <h1>تصدير تواريخ المشتركين القدامى</h1>
  <div style="text-align: center; margin-bottom: 20px;">
    <a href="/subscriber_dates.csv" class="btn" download>📥 تحميل كملف Excel / CSV</a>
    <a href="/subscriber_dates.json" class="btn" download>📥 تحميل كملف JSON</a>
  </div>
  <table>
    <thead>
      <tr>
        <th>اسم المستخدم (يوزر)</th>
        <th>الاسم الكامل</th>
        <th>الهاتف</th>
        <th>الباقة</th>
        <th>تاريخ الانتهاء</th>
      </tr>
    </thead>
    <tbody>
      ${extracted.map(rec => `
        <tr>
          <td>${rec.username}</td>
          <td>${rec.fullname}</td>
          <td>${rec.phone}</td>
          <td>${rec.plan}</td>
          <td style="color: #22c55e; font-weight: bold;">${rec.expiry_date}</td>
        </tr>
      `).join('')}
    </tbody>
  </table>
</body>
</html>
  `;
  fs.writeFileSync(htmlPath, htmlContent, 'utf8');
  console.log(`✅ HTML preview file written successfully to: ${htmlPath}`);

  console.log('🎉 Done! Files are available in the public folder.');
}

main();
