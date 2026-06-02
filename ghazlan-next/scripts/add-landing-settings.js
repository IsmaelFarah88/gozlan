const mysql = require('mysql2/promise');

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
  
  packages_title: "باقات وسرعات حقيقية تلائمك",
  packages_subtitle: "باقات إنترنت لاسلكي بدون حدود للاستخدام المنزلي والشركات",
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

async function run() {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASS || '',
    database: process.env.DB_NAME || 'ghazlan_net'
  });

  console.log('🔄 Checking settings table schema...');

  // Check if table contains column 'landing_settings'
  const [columns] = await conn.query('SHOW COLUMNS FROM settings');
  const hasLandingSettings = columns.some(c => c.Field === 'landing_settings');

  if (!hasLandingSettings) {
    console.log('➕ Adding landing_settings column to settings table...');
    await conn.query('ALTER TABLE settings ADD COLUMN landing_settings LONGTEXT NULL');
    console.log('✅ Column added successfully!');
  } else {
    console.log('ℹ️ landing_settings column already exists.');
  }

  // Fetch current setting row
  const [rows] = await conn.query('SELECT landing_settings FROM settings WHERE id = 1');
  if (rows.length === 0) {
    console.log('➕ Inserting default settings row with landing settings...');
    await conn.query(
      'INSERT INTO settings (id, landing_settings) VALUES (1, ?)',
      [JSON.stringify(defaultLandingSettings)]
    );
    console.log('✅ Default settings inserted.');
  } else if (!rows[0].landing_settings) {
    console.log('📝 Populating existing settings row with default landing page content...');
    await conn.query(
      'UPDATE settings SET landing_settings = ? WHERE id = 1',
      [JSON.stringify(defaultLandingSettings)]
    );
    console.log('✅ Default landing settings updated.');
  } else {
    console.log('ℹ️ landing_settings column is already populated.');
  }

  await conn.end();
  console.log('🎉 Migration completed successfully!');
}

run().catch(err => {
  console.error('❌ Migration failed:', err);
  process.exit(1);
});
