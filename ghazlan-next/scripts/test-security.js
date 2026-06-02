/**
 * Ghazlan Net - Security Audit & Vulnerability Testing Script
 * This script automates verification of authentication, parameterization, and rate limiting.
 * Usage: node scripts/test-security.js
 */

const http = require('http');

const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  cyan: '\x1b[36m'
};

const BASE_URL = 'http://localhost:3000';

function printBanner() {
  console.log(`\n${colors.cyan}${colors.bright}====================================================`);
  console.log(`       🛡️ فاحص واختبار أمان النظام والثغرات 🛡️       `);
  console.log(`====================================================${colors.reset}\n`);
}

function makeRequest(url, method, body = null, headers = {}) {
  return new Promise((resolve, reject) => {
    const options = {
      method: method,
      headers: {
        'Content-Type': 'application/json',
        ...headers
      }
    };

    const req = http.request(url, options, (res) => {
      let data = '';
      res.on('data', (chunk) => {
        data += chunk;
      });
      res.on('end', () => {
        resolve({
          statusCode: res.statusCode,
          headers: res.headers,
          body: data
        });
      });
    });

    req.on('error', (err) => {
      reject(err);
    });

    if (body) {
      req.write(JSON.stringify(body));
    }
    req.end();
  });
}

async function runSecurityTests() {
  printBanner();
  let passed = 0;
  let failed = 0;

  // Test 1: Public route access (Landing Settings)
  console.log(`${colors.bright}الاختبار 1: التحقق من إمكانية الوصول العام للمسارات المفتوحة:${colors.reset}`);
  try {
    const res = await makeRequest(`${BASE_URL}/api/landing-settings`, 'GET');
    if (res.statusCode === 200) {
      console.log(`  ${colors.green}✔ تم الوصول بنجاح للمسار العام (Status: 200)${colors.reset}`);
      passed++;
    } else {
      console.log(`  ${colors.red}✘ فشل اختبار الوصول للمسار العام (Status: ${res.statusCode})${colors.reset}`);
      failed++;
    }
  } catch (err) {
    console.log(`  ${colors.red}✘ فشل الاتصال بالخادم. تأكد من تشغيل السيرفر المحلي على بورت 3000. الخطأ: ${err.message}${colors.reset}`);
    failed++;
    return;
  }
  console.log('');

  // Test 2: Protected Admin Route Access without session
  console.log(`${colors.bright}الاختبار 2: التحقق من عزل وحظر المسارات الإدارية للمستخدم غير المصرح به:${colors.reset}`);
  const protectedRoutes = [
    '/api/settings',
    '/api/users',
    '/api/subscribers',
    '/api/mikrotik',
    '/api/plans',
    '/api/bills',
    '/api/payment-requests',
    '/api/tickets'
  ];

  for (const route of protectedRoutes) {
    try {
      const res = await makeRequest(`${BASE_URL}${route}`, 'GET');
      if (res.statusCode === 401 || res.statusCode === 302 || res.statusCode === 307) {
        console.log(`  ${colors.green}✔ تم حظر الوصول غير المصرح به بنجاح للمسار ${route} (Status: ${res.statusCode})${colors.reset}`);
        passed++;
      } else {
        console.log(`  ${colors.red}✘ تحذير أمني! تم السماح بالوصول أو إرجاع كود خاطئ للمسار ${route} (Status: ${res.statusCode})${colors.reset}`);
        failed++;
      }
    } catch (err) {
      console.log(`  ${colors.red}✘ فشل فحص المسار ${route}. الخطأ: ${err.message}${colors.reset}`);
      failed++;
    }
  }
  console.log('');

  // Test 3: SQL Injection simulation in Login username parameter
  console.log(`${colors.bright}الاختبار 3: اختبار محاكاة حقن قواعد البيانات (SQL Injection) في واجهة تسجيل الدخول:${colors.reset}`);
  const injectionPayloads = [
    { username: "' OR '1'='1", password: 'password123' },
    { username: "admin' --", password: 'password123' },
    { username: "root' UNION SELECT 1,2,3 --", password: 'password123' },
    { username: "' OR 1=1 LIMIT 1 --", password: 'password123' }
  ];

  for (const payload of injectionPayloads) {
    try {
      const res = await makeRequest(`${BASE_URL}/api/auth/login`, 'POST', payload);
      // The application should reject SQL Injection with 400 (Zod schema validation failure) OR 401 (Incorrect password comparison)
      if (res.statusCode === 400 || res.statusCode === 401) {
        console.log(`  ${colors.green}✔ تم التصدي لمحاولة الاختراق بنجاح للحمولة [${payload.username}] (Status: ${res.statusCode})${colors.reset}`);
        passed++;
      } else {
        console.log(`  ${colors.red}✘ ثغرة أمنية محتملة! استجابة الخادم غير متوقعة للحمولة [${payload.username}] (Status: ${res.statusCode})${colors.reset}`);
        failed++;
      }
    } catch (err) {
      console.log(`  ${colors.red}✘ فشل اختبار الاختراق. الخطأ: ${err.message}${colors.reset}`);
      failed++;
    }
  }
  console.log('');

  // Test 4: Brute Force Protection / Rate Limiting Lockout
  console.log(`${colors.bright}الاختبار 4: التحقق من نظام حماية تسجيل الدخول التكراري (Rate Limiting Lockout):${colors.reset}`);
  console.log('  يتم إرسال 6 محاولات تسجيل دخول خاطئة متتالية...');
  const badLoginPayload = { username: 'non_existent_user_99', password: 'incorrect_password' };
  let lockoutWorking = false;
  let attemptsCount = 6;

  for (let i = 1; i <= attemptsCount; i++) {
    try {
      const res = await makeRequest(`${BASE_URL}/api/auth/login`, 'POST', badLoginPayload);
      if (res.statusCode === 429) {
        lockoutWorking = true;
        console.log(`  ${colors.green}✔ تم قفل محاولات تسجيل الدخول وحظر الـ IP بنجاح في المحاولة #${i} (Status: 429 Too Many Requests)${colors.reset}`);
        break;
      } else {
        console.log(`    - محاولة #${i} انتهت برفض اعتيادي (Status: ${res.statusCode})`);
      }
    } catch (err) {
      console.log(`  ${colors.red}✘ فشل فحص حظر الدخول التكراري. الخطأ: ${err.message}${colors.reset}`);
    }
  }

  if (lockoutWorking) {
    passed++;
  } else {
    console.log(`  ${colors.red}✘ فشل اختبار حظر الدخول التكراري! لم يتم إرجاع كود الحظر 429 بعد 6 محاولات.${colors.reset}`);
    failed++;
  }
  console.log('');

  // Summary
  console.log(`${colors.bright}====================================================`);
  console.log(`               خلاصة اختبارات الأمان                 `);
  console.log(`====================================================${colors.reset}`);
  console.log(`  الاختبارات الناجحة: ${colors.green}${passed}${colors.reset}`);
  console.log(`  الاختبارات الفاشلة: ${failed === 0 ? colors.green : colors.red}${failed}${colors.reset}`);
  console.log(`====================================================\n`);
}

runSecurityTests().catch(console.error);
