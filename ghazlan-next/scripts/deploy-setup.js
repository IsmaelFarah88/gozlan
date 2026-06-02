/**
 * Ghazlan Net - Production Deployment Diagnostics & Setup Script
 * Run this on the target VPS/Hosting server to verify environment sanity.
 * Usage: node scripts/deploy-setup.js
 */

const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  cyan: '\x1b[36m',
  bgBlack: '\x1b[40m'
};

function printBanner() {
  console.log(`\n${colors.cyan}${colors.bright}====================================================`);
  console.log(`   🌐 شبكة غزلان نت - فاحص بيئة التشغيل والتثبيت 🌐   `);
  console.log(`====================================================${colors.reset}\n`);
}

function loadEnv() {
  const envPaths = ['.env', '.env.local', '.env.production'];
  let loadedPath = null;
  const env = {};

  for (const p of envPaths) {
    const fullPath = path.join(process.cwd(), p);
    if (fs.existsSync(fullPath)) {
      loadedPath = p;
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
      break; // Load first found env file
    }
  }

  return { env, path: loadedPath };
}

async function runDiagnostics() {
  printBanner();
  let errors = 0;
  let warnings = 0;

  // 1. Check NodeJS version
  const nodeVersion = process.version;
  const majorVersion = parseInt(nodeVersion.replace('v', '').split('.')[0]);
  console.log(`${colors.bright}1. فحص بيئة Node.js:${colors.reset}`);
  if (majorVersion >= 18) {
    console.log(`  ${colors.green}✔ إصدار Node.js الحالي: ${nodeVersion} (مناسب للتشغيل)${colors.reset}`);
  } else {
    console.log(`  ${colors.red}✘ إصدار Node.js الحالي: ${nodeVersion} (غير مستحسن، يرجى الترقية إلى الإصدار 18+ أو أعلى)${colors.reset}`);
    errors++;
  }

  console.log('');

  // 2. Check Environment Variables
  console.log(`${colors.bright}2. فحص ملفات الإعدادات والبيئة (.env):${colors.reset}`);
  const { env, path: envPath } = loadEnv();

  if (envPath) {
    console.log(`  ${colors.green}✔ تم العثور على ملف الإعدادات: ${envPath}${colors.reset}`);
    const requiredVars = ['DB_HOST', 'DB_USER', 'DB_NAME', 'JWT_SECRET'];
    let varsOk = true;
    for (const v of requiredVars) {
      if (env[v]) {
        console.log(`    - ${v}: ${colors.green}نشط${colors.reset}`);
      } else {
        console.log(`    - ${v}: ${colors.red}مفقود!${colors.reset}`);
        varsOk = false;
        errors++;
      }
    }
  } else {
    console.log(`  ${colors.red}✘ لم يتم العثور على ملف إعدادات بيئة العمل (.env أو .env.local). يرجى إنشاء الملف.${colors.reset}`);
    errors++;
  }

  console.log('');

  // 3. Database Connectivity & Schema Inspection
  console.log(`${colors.bright}3. فحص الاتصال بقاعدة بيانات MySQL والجداول:${colors.reset}`);
  if (env.DB_HOST) {
    let connection;
    try {
      connection = await mysql.createConnection({
        host: env.DB_HOST,
        user: env.DB_USER,
        password: env.DB_PASS || '',
        database: env.DB_NAME
      });

      console.log(`  ${colors.green}✔ تم الاتصال بنجاح بقاعدة البيانات ${env.DB_NAME} على المضيف ${env.DB_HOST}${colors.reset}`);

      // Inspect tables
      const [tablesResult] = await connection.query('SHOW TABLES');
      const tablesList = tablesResult.map(row => Object.values(row)[0]);
      console.log(`    - الجداول المتاحة في قاعدة البيانات: [${tablesList.join(', ')}]`);

      const expectedTables = ['settings', 'users', 'subscribers', 'plans', 'bills', 'payment_requests', 'support_tickets'];
      let tablesOk = true;
      for (const t of expectedTables) {
        if (tablesList.includes(t)) {
          console.log(`    - جدول ${t}: ${colors.green}موجود${colors.reset}`);
        } else {
          console.log(`    - جدول ${t}: ${colors.red}مفقود! يرجى تهيئة الجداول باستخدام مهاجرة قاعدة البيانات.${colors.reset}`);
          tablesOk = false;
          errors++;
        }
      }

      // Check settings table schema for landing_settings column
      if (tablesList.includes('settings')) {
        const [columnsResult] = await connection.query('DESCRIBE settings');
        const hasLandingSettings = columnsResult.some(col => col.Field === 'landing_settings');
        if (hasLandingSettings) {
          console.log(`    - عمود landing_settings (محرر الصفحة الهبوط): ${colors.green}موجود وجاهز${colors.reset}`);
        } else {
          console.log(`    - عمود landing_settings: ${colors.yellow}⚠️ غير موجود! يرجى تشغيل سكربت الترقية scripts/add-landing-settings.js${colors.reset}`);
          warnings++;
        }
      }

    } catch (err) {
      console.log(`  ${colors.red}✘ فشل الاتصال بقاعدة البيانات. خطأ: ${err.message}${colors.reset}`);
      errors++;
    } finally {
      if (connection) await connection.end();
    }
  } else {
    console.log(`  ${colors.yellow}⚠️ تم تخطي فحص قاعدة البيانات بسبب فقدان إعدادات الاتصال.${colors.reset}`);
    warnings++;
  }

  console.log('');

  // 4. Production Build Verification
  console.log(`${colors.bright}4. فحص ملفات بناء المشروع (Next.js Build Files):${colors.reset}`);
  const buildPath = path.join(process.cwd(), '.next');
  if (fs.existsSync(buildPath)) {
    const stats = fs.statSync(buildPath);
    console.log(`  ${colors.green}✔ تم العثور على مجلد البناء (.next). المشروع مبني وجاهز للتشغيل.${colors.reset} (آخر تحديث: ${stats.mtime.toLocaleString('ar-SA')})`);
  } else {
    console.log(`  ${colors.red}✘ مجلد البناء (.next) مفقود! يرجى تشغيل الأمر npm run build لبناء المشروع قبل التشغيل.${colors.reset}`);
    errors++;
  }

  console.log('');

  // 5. Output Summary & Deployment Instructions
  console.log(`${colors.bright}====================================================`);
  console.log(`             خلاصة الفحص والتشخيص                   `);
  console.log(`====================================================${colors.reset}`);
  console.log(`  عدد الأخطاء الحرجة: ${errors === 0 ? colors.green : colors.red}${errors}${colors.reset}`);
  console.log(`  عدد التنبيهات:      ${warnings === 0 ? colors.green : colors.yellow}${warnings}${colors.reset}`);
  console.log(`====================================================\n`);

  if (errors === 0) {
    console.log(`${colors.green}${colors.bright}🎉 النظام مهيأ بالكامل للعمل ومستعد للرفع للإنتاج!${colors.reset}\n`);
    showDeploymentSteps();
  } else {
    console.log(`${colors.red}${colors.bright}❌ يرجى إصلاح الأخطاء الحرجة المذكورة أعلاه قبل البدء في رفع المشروع للإنتاج.${colors.reset}\n`);
  }
}

function showDeploymentSteps() {
  console.log(`${colors.bright}📋 تعليمات التشغيل في بيئة الإنتاج الاستضافة VPS:${colors.reset}\n`);
  console.log(`${colors.cyan}الخطوة الأولى: تشغيل الخدمة عبر PM2 لتبقى عاملة في الخلفية:${colors.reset}`);
  console.log(`  1. قم بتثبيت PM2 عالمياً (إذا لم يكن مثبتاً):`);
  console.log(`     ${colors.bright}npm install -g pm2${colors.reset}`);
  console.log(`  2. قم بتشغيل التطبيق عبر مدير العمليات PM2:`);
  console.log(`     ${colors.bright}pm2 start npm --name "ghazlan-net" -- start${colors.reset}`);
  console.log(`  3. لضمان تشغيل التطبيق التلقائي عند إعادة إقلاع السيرفر:`);
  console.log(`     ${colors.bright}pm2 startup && pm2 save${colors.reset}\n`);

  console.log(`${colors.cyan}الخطوة الثانية: إعداد خادم Nginx العكسي لتمرير الطلبات وتأمين البورت:${colors.reset}`);
  console.log(`  1. قم بإنشاء ملف إعداد للموقع في مسار Nginx:`);
  console.log(`     ${colors.bright}sudo nano /etc/nginx/sites-available/ghazlan.net${colors.reset}`);
  console.log(`  2. ضع إعدادات البروكسي العكسي التالية (مع استبدال الدومين بدومينك الفعلي):`);
  console.log(`${colors.yellow}
server {
    listen 80;
    server_name ghazlan.net www.ghazlan.net;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
${colors.reset}`);
  console.log(`  3. قم بتفعيل إعدادات الموقع وإعادة تشغيل Nginx:`);
  console.log(`     ${colors.bright}sudo ln -s /etc/nginx/sites-available/ghazlan.net /etc/nginx/sites-enabled/`);
  console.log(`     sudo nginx -t && sudo systemctl restart nginx${colors.reset}\n`);

  console.log(`${colors.cyan}الخطوة الثالثة: تفعيل شهادة الأمان المجانية SSL عبر Let's Encrypt / Certbot:${colors.reset}`);
  console.log(`  1. قم بتثبيت Certbot وموديل Nginx:`);
  console.log(`     ${colors.bright}sudo apt install certbot python3-certbot-nginx${colors.reset}`);
  console.log(`  2. استخرج شهادة الأمان وحدث ملف Nginx تلقائياً:`);
  console.log(`     ${colors.bright}sudo certbot --nginx -d ghazlan.net -d www.ghazlan.net${colors.reset}\n`);
}

runDiagnostics().catch(console.error);
