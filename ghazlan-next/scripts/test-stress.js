/**
 * Ghazlan Net - Concurrency & Stress Testing Script
 * Simulates concurrent request spikes and calculates latency percentiles (P50, P90, P99).
 * Usage: node scripts/test-stress.js [concurrency] [totalRequests] [targetUrl]
 * Example: node scripts/test-stress.js 50 500 http://localhost:3000/api/landing-settings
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

const args = process.argv.slice(2);
const CONCURRENCY = parseInt(args[0]) || 50;
const TOTAL_REQUESTS = parseInt(args[1]) || 500;
const TARGET_URL = args[2] || 'http://localhost:3000/api/landing-settings';

function printBanner() {
  console.log(`\n${colors.cyan}${colors.bright}====================================================`);
  console.log(`      ⚡ فاحص الضغط والأداء والطلبات المتزامنة ⚡      `);
  console.log(`====================================================${colors.reset}\n`);
}

function singleRequest(url) {
  return new Promise((resolve) => {
    const start = process.hrtime();
    const req = http.get(url, (res) => {
      let body = '';
      res.on('data', () => {});
      res.on('end', () => {
        const diff = process.hrtime(start);
        const ms = (diff[0] * 1000) + (diff[1] / 1000000);
        resolve({ success: res.statusCode === 200, latency: ms, statusCode: res.statusCode });
      });
    });

    req.on('error', (err) => {
      const diff = process.hrtime(start);
      const ms = (diff[0] * 1000) + (diff[1] / 1000000);
      resolve({ success: false, latency: ms, error: err.message });
    });
    req.end();
  });
}

async function runStressTest() {
  printBanner();
  console.log(`${colors.bright}إعدادات فحص الأداء الحالي:${colors.reset}`);
  console.log(`  - رابط الهدف:   ${colors.cyan}${TARGET_URL}${colors.reset}`);
  console.log(`  - معدل التزامن:  ${colors.yellow}${CONCURRENCY}${colors.reset} طلب متوازي في نفس اللحظة`);
  console.log(`  - إجمالي الطلبات: ${colors.yellow}${TOTAL_REQUESTS}${colors.reset} طلب`);
  console.log(`\nبدء الاختبار الميداني...`);

  const startTime = Date.now();
  const results = [];
  let completed = 0;

  // Run requests in batches of CONCURRENCY size
  for (let i = 0; i < TOTAL_REQUESTS; i += CONCURRENCY) {
    const batchSize = Math.min(CONCURRENCY, TOTAL_REQUESTS - i);
    const batchPromises = [];
    
    for (let j = 0; j < batchSize; j++) {
      batchPromises.push(singleRequest(TARGET_URL).then(res => {
        completed++;
        if (completed % Math.ceil(TOTAL_REQUESTS / 10) === 0 || completed === TOTAL_REQUESTS) {
          const pct = Math.round((completed / TOTAL_REQUESTS) * 100);
          process.stdout.write(`  [جاري التحميل] تم إنجاز ${completed}/${TOTAL_REQUESTS} طلب (${pct}%)\r`);
        }
        return res;
      }));
    }

    const batchResults = await Promise.all(batchPromises);
    results.push(...batchResults);
  }

  const durationSec = (Date.now() - startTime) / 1000;
  console.log('\n\nتحليل البيانات الحسابية واستخراج الإحصائيات...\n');

  // Compute metrics
  const successCount = results.filter(r => r.success).length;
  const failureCount = TOTAL_REQUESTS - successCount;
  const latencies = results.map(r => r.latency).sort((a, b) => a - b);
  
  const minLatency = latencies[0] || 0;
  const maxLatency = latencies[latencies.length - 1] || 0;
  const sumLatency = latencies.reduce((a, b) => a + b, 0);
  const avgLatency = sumLatency / TOTAL_REQUESTS || 0;
  
  // Percentiles
  const p50 = latencies[Math.floor(latencies.length * 0.50)] || 0;
  const p90 = latencies[Math.floor(latencies.length * 0.90)] || 0;
  const p99 = latencies[Math.floor(latencies.length * 0.99)] || 0;
  
  const rps = TOTAL_REQUESTS / durationSec;

  // Print results
  console.log(`${colors.bright}====================================================`);
  console.log(`              خلاصة تقرير فحص الأداء                  `);
  console.log(`====================================================${colors.reset}`);
  console.log(`  زمن الاختبار الكلي:    ${colors.cyan}${durationSec.toFixed(2)} ثانية${colors.reset}`);
  console.log(`  معدل نقل البيانات (RPS):  ${colors.bright}${colors.green}${rps.toFixed(2)} طلب/ثانية${colors.reset}`);
  console.log(`  الطلبات الناجحة:      ${colors.green}${successCount}${colors.reset} (${((successCount/TOTAL_REQUESTS)*100).toFixed(1)}%)`);
  console.log(`  الطلبات الفاشلة:      ${failureCount === 0 ? colors.green : colors.red}${failureCount}${colors.reset} (${((failureCount/TOTAL_REQUESTS)*100).toFixed(1)}%)`);
  console.log(`----------------------------------------------------`);
  console.log(`  أسرع استجابة (Min):   ${minLatency.toFixed(1)} مللي ثانية`);
  console.log(`  أبطأ استجابة (Max):   ${maxLatency.toFixed(1)} مللي ثانية`);
  console.log(`  متوسط زمن الاستجابة:   ${colors.yellow}${avgLatency.toFixed(1)} مللي ثانية${colors.reset}`);
  console.log(`----------------------------------------------------`);
  console.log(`  مؤشر P50 (الوسيط):     ${p50.toFixed(1)} مللي ثانية`);
  console.log(`  مؤشر P90 (الأعظمي):    ${colors.yellow}${p90.toFixed(1)} مللي ثانية${colors.reset}`);
  console.log(`  مؤشر P99 (الحرج):      ${colors.red}${p99.toFixed(1)} مللي ثانية${colors.reset}`);
  console.log(`====================================================\n`);
}

runStressTest().catch(console.error);
