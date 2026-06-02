/**
 * Ghazlan Net - Functional Integration Testing Script
 * This script automates checks on backend API routes and validates response JSON shapes.
 * Usage: node scripts/test-integration.js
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
  console.log(`     🔗 فاحص وتكامل الخدمات ونزاهة البيانات 🔗       `);
  console.log(`====================================================${colors.reset}\n`);
}

function fetchJson(url, options = {}) {
  return new Promise((resolve, reject) => {
    const opts = {
      ...options,
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
        ...(options.headers || {})
      }
    };

    const req = http.request(url, opts, (res) => {
      let data = '';
      res.on('data', chunk => { data += chunk; });
      res.on('end', () => {
        try {
          const parsed = data ? JSON.parse(data) : {};
          resolve({ status: res.statusCode, headers: res.headers, json: parsed });
        } catch (e) {
          resolve({ status: res.statusCode, headers: res.headers, error: 'JSON_PARSE_ERROR', raw: data });
        }
      });
    });

    req.on('error', err => reject(err));
    req.end();
  });
}

async function runIntegrationTests() {
  printBanner();
  let passed = 0;
  let failed = 0;

  // Test 1: Check landing settings schema and defaults
  console.log(`${colors.bright}الاختبار 1: التحقق من هيكل بيانات الصفحة الرئيسية العامة (landing-settings):${colors.reset}`);
  try {
    const res = await fetchJson(`${BASE_URL}/api/landing-settings`);
    if (res.status === 200 && res.json && res.json.settings) {
      const s = res.json.settings.landing_settings || {};
      console.log(`  ${colors.green}✔ تم الاتصال بالخدمة العامة واسترجاع البيانات بنجاح.${colors.reset}`);
      
      const expectedKeys = ['hero_title', 'about_title', 'receiver_title', 'uptime_title', 'contact_title', 'packages_title'];
      let keysOk = true;
      for (const k of expectedKeys) {
        if (s[k]) {
          console.log(`    - حقل ${k}: ${colors.green}موجود وسليم${colors.reset}`);
        } else {
          console.log(`    - حقل ${k}: ${colors.red}مفقود!${colors.reset}`);
          keysOk = false;
        }
      }
      
      if (keysOk) passed++;
      else failed++;
    } else {
      console.log(`  ${colors.red}✘ فشل اختبار استدعاء إعدادات صفحة الهبوط. كود الاستجابة: ${res.status}${colors.reset}`);
      failed++;
    }
  } catch (err) {
    console.log(`  ${colors.red}✘ خطأ في الاتصال بالسيرفر المحلي (تأكد من تشغيل npm run dev أولاً). التفاصيل: ${err.message}${colors.reset}`);
    failed++;
    return;
  }
  console.log('');

  // Test 2: Check current user session endpoint responses
  console.log(`${colors.bright}الاختبار 2: التحقق من واجهة التحقق الذاتي من الجلسة (/api/auth/me):${colors.reset}`);
  try {
    const res = await fetchJson(`${BASE_URL}/api/auth/me`);
    // Should return 401 since we are not authenticated
    if (res.status === 401 && res.json.error === 'Unauthorized') {
      console.log(`  ${colors.green}✔ الخدمة تعمل بشكل صحيح وترفض الطلبات المجهولة برفض سليم (Status: 401, Error: Unauthorized)${colors.reset}`);
      passed++;
    } else if (res.status === 200 && res.json.user) {
      console.log(`  ${colors.yellow}⚠️ الخادم أرجع جلسة نشطة بالفعل لمستخدم متصل حالياً (Status: 200)${colors.reset}`);
      passed++;
    } else {
      console.log(`  ${colors.red}✘ استجابة غير متوقعة من واجهة الجلسة. كود: ${res.status}, الاستجابة: ${JSON.stringify(res.json)}${colors.reset}`);
      failed++;
    }
  } catch (err) {
    console.log(`  ${colors.red}✘ فشل فحص الجلسة. الخطأ: ${err.message}${colors.reset}`);
    failed++;
  }
  console.log('');

  // Test 3: Validate API Plan list requirements
  console.log(`${colors.bright}الاختبار 3: التحقق من حماية واجهة إدارة خطط وباقات الإنترنت (/api/plans):${colors.reset}`);
  try {
    const res = await fetchJson(`${BASE_URL}/api/plans`);
    if (res.status === 401) {
      console.log(`  ${colors.green}✔ تم التحقق من حظر الوصول المجهول لخطط وباقات الإنترنت (Status: 401)${colors.reset}`);
      passed++;
    } else {
      console.log(`  ${colors.red}✘ فشل اختبار الأمان لواجهة الباقات. كود: ${res.status}${colors.reset}`);
      failed++;
    }
  } catch (err) {
    console.log(`  ${colors.red}✘ فشل فحص خطط الباقات. الخطأ: ${err.message}${colors.reset}`);
    failed++;
  }
  console.log('');

  // Summary
  console.log(`${colors.bright}====================================================`);
  console.log(`             خلاصة اختبارات تكامل الخدمات             `);
  console.log(`====================================================${colors.reset}`);
  console.log(`  الاختبارات الناجحة: ${colors.green}${passed}${colors.reset}`);
  console.log(`  الاختبارات الفاشلة: ${failed === 0 ? colors.green : colors.red}${failed}${colors.reset}`);
  console.log(`====================================================\n`);
}

runIntegrationTests().catch(console.error);
