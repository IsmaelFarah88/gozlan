const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  cyan: '\x1b[36m'
};

const defaultLandingSettings = {
  hero_title: "أسرع اتصال إنترنت لاسلكي في الغزلانية وريفها",
  hero_subtitle: "تغطية لاسلكية ذكية بأسعار منافسة",
  hero_description: "استمتع باتصال إنترنت حقيقي، سريع ومستقر طوال اليوم. شبكتنا مجهزة بأحدث التقنيات الهندسية ومحطات البث المدعومة بالطاقة البديلة لضمان بقائك متصلاً دون انقطاع.",
  hero_cta_whatsapp_text: "اطلب تركيب خط الآن",
  hero_cta_whatsapp_msg: "مرحباً شبكة غزلان نت، أريد الاستفسار عن طلب تركيب خط إنترنت جديد",
  hero_cta_packages_text: "تصفح الباقات المتوفرة",
  
  about_badge: "معدات برج البث المتطورة",
  about_title: "أبراج بث عالية الكفاءة مع سكترات بث وأطباق PowerBeam",
  about_description: "تتسلح أبراجنا بـ سكترات بث قطاعية (Sector Antennas) دقيقة موجهة بزاوية 120 درجة لتأمين تغطية دائرية متكاملة للمنطقة. بالإضافة لـ أطباق PowerBeam Parabolic متطورة ذات كسب عالٍ لتوجيه وتكثيف الإشارات اللاسلكية ومنع التداخل.",
  about_card1_title: "صحون PowerBeam",
  about_card1_desc: "أطباق دائرية عالية التوجيه والتركيز، تُرسل الإشارات على مسافات بعيدة بمقاومة ممتازة للتشويش والظروف الجوية.",
  about_card2_title: "سكترات قطاعية (Sectors)",
  about_card2_desc: "هوائيات مستطيلة تقوم بتغطية قطاعات واسعة، وتوزيع الخدمة للمشتركين بانتظام وسعة تحميل عالية جداً.",
  
  receiver_badge: "أجهزة الاستقبال عند المشتركين",
  receiver_title: "مستقبلات LiteBeam M5 بدقة وجودة بث استثنائية",
  receiver_description: "نضمن لك إشارة ممتازة وثابتة عبر تركيب جهاز LiteBeam M5 على سطح منزلك. يتميز الـ LiteBeam بعاكسه الشبكي المنحني الفريد ومحور التغذية الذكي الموجه بدقة بالغة نحو البرج، ليركز الموجات ويمنع انقطاع الإنترنت.",
  receiver_card1_title: "العاكس الشبكي (Grid)",
  receiver_card1_desc: "تصميم منحني شبكي يجمع إشارة البرج بتركيز تام ويوفر ثباتاً فائقاً حتى في أوقات الرياح القوية والطقس العاصف.",
  receiver_card2_title: "توجيه ذكي دقيق",
  receiver_card2_desc: "نقوم بتوجيه الإشارة نحو أقرب برج بث بدقة السنتيمتر عبر أجهزة فحص إلكترونية لضمان أفضل قوة إشارة.",
  
  uptime_badge: "استدامة البث والإنترنت",
  uptime_title: "عمل مستمر طوال اليوم أبراج بث مدعومة بالطاقة البديلة",
  uptime_description: "ندرك مدى أهمية استمرار اتصالك بالإنترنت في العمل والمنزل. لذلك، جهزنا جميع أبراج البث بأنظمة بطاريات طاقة بديلة متطورة وألواح طاقة شمسية عالية السعة لضمان بقاء الإنترنت فعالاً ودون انقطاع حتى مع فترات التقنين الطويلة.",
  uptime_card_title: "أبراج بث تعمل بالطاقة الشمسية",
  uptime_card_desc: "اتصالك لا يعتمد على شبكة الكهرباء العامة! استمر بالتصفح ومتابعة أعمالك في أي وقت وبأعلى استقرار.",
  
  contact_title: "يسعدنا تواصلك معنا دائماً",
  contact_description: "اتصل بنا أو تواصل فوراً معنا للحصول على دعم فني أو لطلب تفعيل واشتراك جديد",
  contact_phone_display: "0935 889 123",
  contact_phone_number: "+963935889123",
  contact_address: "سوريا، ريف دمشق، الغزلانية - الشارع العام",
  
  packages_list: [
    {
      name: "الباقة الفضية",
      speed: "4 ميغابت",
      desc: "تصفح مستقر وتواصل اجتماعي سريع",
      features: "إنترنت حقيقي غير محدود, مناسب لشاشات التلفاز الذكية",
      whatsapp_msg: "مرحباً شبكة غزلان نت، أريد الاشتراك في الباقة الفضية (4 ميغابت)"
    },
    {
      name: "الباقة الذهبية",
      speed: "8 ميغابت",
      desc: "مثالية لمشاهدة الفيديو والعمل والألعاب",
      features: "سرعة بث فيديو عالية ودون انقطاع, استجابة ممتازة للألعاب أونلاين",
      whatsapp_msg: "مرحباً شبكة غزلان نت، أريد الاشتراك في الباقة الذهبية (8 ميغابت)",
      popular: true
    },
    {
      name: "الباقة البلاتينية",
      speed: "16 ميغابت",
      desc: "سرعات تنزيل ورفع ممتازة للمكاتب والشركات",
      features: "سرعة تنزيل فائقة للملفات الضخمة, تشغيل فوري وبجودة 4K",
      whatsapp_msg: "مرحباً شبكة غزلان نت، أريد الاشتراك في الباقة البلاتينية (16 ميغابت)"
    },
    {
      name: "الباقة الفائقة",
      speed: "24 ميغابت",
      desc: "سرعة خارقة دون أي قيود للمحترفين",
      features: "تحميل غير محدود بسرعات استثنائية, دعم فني ومراقبة بأولوية قصوى",
      whatsapp_msg: "مرحباً شبكة غزلان نت، أريد الاشتراك في الباقة الفائقة (24 ميغابت)"
    }
  ]
};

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

async function clean() {
  const env = loadEnv();
  const adminPassHash = '$2b$10$Hq.sLwCarqUTqxMav5DbROwTuBkZ4FWwI9azjSCt1gIXulHE7LbwC';
  const dbHost = env.DB_HOST || '127.0.0.1';
  const dbUser = env.DB_USER || 'root';
  const dbPass = env.DB_PASS || '';
  const dbName = env.DB_NAME || 'ghazlan_net';

  console.log(`\n${colors.cyan}${colors.bright}====================================================`);
  console.log(`       🗑️ تنظيف وتهيئة قاعدة بيانات شبكة غزلان نت 🗑️       `);
  console.log(`====================================================${colors.reset}\n`);

  console.log(`🔄 جاري الاتصال بخادم MySQL على ${dbHost}...`);
  const conn = await mysql.createConnection({
    host: dbHost,
    user: dbUser,
    password: dbPass,
    multipleStatements: true
  });

  console.log('✅ تم الاتصال بنجاح.');

  console.log(`🔄 جاري حذف قاعدة البيانات القديمة ${dbName} إن وجدت...`);
  await conn.query(`DROP DATABASE IF EXISTS ${dbName}`);
  console.log('✅ تم حذف قاعدة البيانات القديمة.');

  console.log(`🔄 جاري قراءة ملف الهيكل database.sql...`);
  const sqlPath = path.join(__dirname, '../database.sql');
  if (!fs.existsSync(sqlPath)) {
    throw new Error('لم يتم العثور على ملف database.sql في جذر المشروع!');
  }
  const sqlContent = fs.readFileSync(sqlPath, 'utf8');

  console.log('🔄 جاري تعطيل التحقق من المفاتيح الأجنبية...');
  await conn.query('SET FOREIGN_KEY_CHECKS = 0');

  console.log(`🔄 جاري إنشاء قاعدة البيانات واستيراد الهيكل والجداول...`);
  await conn.query(sqlContent);
  
  console.log('🔄 جاري تفعيل التحقق من المفاتيح الأجنبية...');
  await conn.query('SET FOREIGN_KEY_CHECKS = 1');
  console.log('✅ تم بناء الجداول وتطبيق الهيكل الافتراضي بنجاح.');

  console.log(`🔄 جاري تحديد قاعدة البيانات ${dbName} لتحديث إعدادات الواجهة...`);
  await conn.query(`USE ${dbName}`);

  console.log('🔄 جاري إدخال الباقات الافتراضية...');
  // Ensure default plans are inserted if they are not inside database.sql
  // First clear any plans if any exist
  await conn.query('DELETE FROM plans');
  await conn.execute(
    `INSERT INTO plans (name, price, speed_limit, mikrotik_profile, is_active) VALUES
     ('2M', 15000, '2M', '2M', 1),
     ('4M', 20000, '4M', '4M', 1),
     ('6M', 25000, '6M', '6M', 1),
     ('8M', 30000, '8M', '8M', 1),
     ('16M', 50000, '16M', '16M', 1),
     ('24M', 70000, '24M', '24M', 1)`
  );
  console.log('✅ تم إدخال الباقات.');

  console.log('🔄 جاري إعداد وتحديث محتوى الصفحة الهبوط (Landing Settings)...');
  await conn.execute(
    'UPDATE settings SET landing_settings = ? WHERE id = 1',
    [JSON.stringify(defaultLandingSettings)]
  );
  console.log('✅ تم إعداد الصفحة الهبوط الافتراضية.');

  await conn.end();
  console.log(`\n${colors.green}${colors.bright}🎉 تم تنظيف قاعدة البيانات وتجهيزها للعمل الفوري بنجاح!${colors.reset}\n`);
}

clean().catch(err => {
  console.error(`${colors.red}❌ حدث خطأ أثناء تنظيف قاعدة البيانات:${colors.reset}`, err);
  process.exit(1);
});
