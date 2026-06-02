import { query } from '@/lib/db';
import { RowDataPacket } from 'mysql2';
import Link from 'next/link';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'غزلان نت | أسرع اتصال إنترنت لاسلكي في الغزلانية وريفها',
  description: 'شبكة غزلان نت لتقديم خدمات الإنترنت اللاسلكي فائق السرعة والمستقر في الغزلانية وريف دمشق. باقات حقيقية ودعم فني متميز.',
};

export const revalidate = 0;
export const dynamic = 'force-dynamic';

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

async function getSettings() {
  try {
    const rows = await query<Array<RowDataPacket>>(
      'SELECT admin_phone, plan_2m_price, plan_4m_price, plan_6m_price, plan_8m_price, plan_16m_price, plan_24m_price, plan_30m_price, plan_60m_price, plan_120m_price, landing_settings FROM settings WHERE id = 1'
    );
    const settings = rows[0] || {};
    
    if (settings.landing_settings && typeof settings.landing_settings === 'string') {
      try {
        settings.landing_settings = JSON.parse(settings.landing_settings);
      } catch (e) {
        console.error('Error parsing landing settings:', e);
        settings.landing_settings = null;
      }
    }
    return settings;
  } catch (error) {
    console.error('DB fetch settings failed, using defaults:', error);
    return {
      admin_phone: '0966655202',
      plan_4m_price: 20000,
      plan_8m_price: 30000,
      plan_16m_price: 50000,
      plan_24m_price: 70000,
      landing_settings: defaultLandingSettings
    };
  }
}

export default async function Home() {
  const dbData = await getSettings();
  const ls = dbData.landing_settings || defaultLandingSettings;
  const adminPhone = dbData.admin_phone || '0966655202';
  
  const getPlanPrice = (index: number) => {
    if (index === 0) return dbData.plan_4m_price || 20000;
    if (index === 1) return dbData.plan_8m_price || 30000;
    if (index === 2) return dbData.plan_16m_price || 50000;
    if (index === 3) return dbData.plan_24m_price || 70000;
    return 0;
  };

  const contactPhone = ls.contact_phone_number || '+963935889123';
  const contactPhoneDisplay = ls.contact_phone_display || '0935 889 123';
  const packagesList = ls.packages_list || defaultLandingSettings.packages_list;

  const sections = [
    { id: 'about', label: 'من نحن' },
    { id: 'tower', label: 'برج البث' },
    { id: 'receiver', label: 'أجهزة الاستقبال' },
    { id: 'uptime', label: 'استدامة البث' },
    { id: 'packages', label: 'باقات السرعة' },
    { id: 'contact', label: 'اتصل بنا' },
  ];

  return (
    <div className="min-h-screen bg-[#050505] text-[#eee] font-cairo selection:bg-[#d4af37] selection:text-black overflow-x-hidden relative">
      
      {/* Dynamic Keyframes Animation Injector */}
      <style dangerouslySetInnerHTML={{__html: `
        @keyframes float {
          0%, 100% { transform: translateY(0px) scale(1); }
          50% { transform: translateY(-10px) scale(1.02); }
        }
        @keyframes pulseGlow {
          0%, 100% { opacity: 0.15; filter: blur(80px); }
          50% { opacity: 0.3; filter: blur(100px); }
        }
        .animate-float {
          animation: float 6s ease-in-out infinite;
        }
        .animate-pulse-glow {
          animation: pulseGlow 8s ease-in-out infinite;
        }
      `}} />

      {/* Background ambient glowing grids */}
      <div className="absolute top-[10%] left-[10%] w-[300px] md:w-[600px] h-[300px] md:h-[600px] bg-[#d4af37]/5 rounded-full blur-[100px] pointer-events-none z-0 animate-pulse-glow" />
      <div className="absolute bottom-[20%] right-[10%] w-[250px] md:w-[500px] h-[250px] md:h-[500px] bg-[#d4af37]/3 rounded-full blur-[100px] pointer-events-none z-0" />

      {/* Header/Navbar */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-black/70 backdrop-blur-xl border-b border-[#151515] px-4 md:px-12 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="text-[#d4af37] text-2xl drop-shadow-[0_0_8px_rgba(212,175,55,0.5)]">
            <i className="fas fa-broadcast-tower animate-pulse" />
          </div>
          <span className="font-black text-xl text-transparent bg-clip-text bg-gradient-to-r from-[#fceabb] via-[#d4af37] to-[#b38b1b]">
            غزلان نت
          </span>
        </div>
        
        {/* Navigation links */}
        <nav className="hidden lg:flex items-center gap-8 text-xs font-bold text-gray-400">
          {sections.map((sect) => (
            <a
              key={sect.id}
              href={`#${sect.id}`}
              className="hover:text-[#d4af37] transition-colors duration-300"
            >
              {sect.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          <a
            href={`https://wa.me/${adminPhone.replace('+', '')}?text=${encodeURIComponent(ls.hero_cta_whatsapp_msg)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden sm:flex items-center gap-2 text-xs font-bold bg-green-600/10 border border-green-500/30 text-green-400 px-3.5 py-1.5 rounded-xl hover:bg-green-600 hover:text-white transition-all cursor-pointer shadow-[0_0_15px_rgba(34,197,94,0.1)]"
          >
            <i className="fab fa-whatsapp" />
            <span>طلب فوري</span>
          </a>
          <Link
            href="/login"
            className="px-4 py-2 bg-[#111] hover:bg-[#d4af37] border border-[#222] hover:border-black text-[#d4af37] hover:text-black font-black text-xs rounded-xl transition-all duration-300 shadow-[0_4px_12px_rgba(0,0,0,0.5)]"
          >
            بوابة المشتركين والوكلاء
          </Link>
        </div>
      </header>

      {/* Main Landing Page Content */}
      <main className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-32 pb-20">
        
        {/* Section 1: Hero Section */}
        <section id="about" className="min-h-[80vh] flex flex-col lg:flex-row items-center justify-between gap-12 py-16 border-b border-[#121212]">
          <div className="w-full lg:w-1/2 text-right order-2 lg:order-1">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#d4af37]/10 border border-[#d4af37]/20 rounded-full text-[#d4af37] text-[10px] font-bold mb-6">
              <span className="w-1.5 h-1.5 rounded-full bg-[#d4af37] animate-ping" />
              {ls.hero_subtitle}
            </div>
            
            <h1 className="text-4xl sm:text-5xl md:text-6xl font-black mb-6 leading-[1.25] text-white">
              {ls.hero_title.split(' ').slice(0, -2).join(' ')} <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#fceabb] via-[#d4af37] to-[#b38b1b] drop-shadow-sm">
                {ls.hero_title.split(' ').slice(-2).join(' ')}
              </span>
            </h1>
            
            <p className="text-xs sm:text-sm text-gray-400 mb-8 leading-relaxed font-semibold max-w-xl">
              {ls.hero_description}
            </p>

            <div className="flex flex-col sm:flex-row gap-4 justify-start items-center w-full max-w-lg">
              <a
                href={`https://wa.me/${adminPhone.replace('+', '')}?text=${encodeURIComponent(ls.hero_cta_whatsapp_msg)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full sm:w-auto px-7 py-3.5 bg-gradient-to-r from-[#b38b1b] via-[#d4af37] to-[#b38b1b] hover:from-[#d4af37] hover:to-[#b38b1b] text-black font-black text-xs rounded-xl shadow-[0_4px_20px_rgba(212,175,55,0.25)] transition-all duration-300 hover:scale-[1.03] cursor-pointer text-center flex items-center justify-center gap-2"
              >
                <i className="fab fa-whatsapp text-base" />
                <span>{ls.hero_cta_whatsapp_text}</span>
              </a>
              <a
                href="#packages"
                className="w-full sm:w-auto px-7 py-3.5 bg-[#111] hover:bg-[#1a1a1a] border border-[#222] hover:border-[#d4af37]/40 text-gray-300 font-bold text-xs rounded-xl transition-all duration-200 text-center"
              >
                {ls.hero_cta_packages_text}
              </a>
            </div>
          </div>

          {/* Right Column: Premium Glowing SVG Illustration */}
          <div className="w-full lg:w-1/2 flex items-center justify-center order-1 lg:order-2">
            <div className="w-full max-w-[400px] aspect-square relative animate-float">
              {/* Backlight */}
              <div className="absolute inset-0 bg-[#d4af37]/5 rounded-full filter blur-xl pointer-events-none" />
              
              <svg viewBox="0 0 400 400" className="w-full h-full relative z-10 filter drop-shadow-[0_0_20px_rgba(212,175,55,0.2)]">
                <defs>
                  <radialGradient id="goldGlow" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#d4af37" stopOpacity="0.2" />
                    <stop offset="100%" stopColor="#d4af37" stopOpacity="0" />
                  </radialGradient>
                  <linearGradient id="towerGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#fceabb" />
                    <stop offset="50%" stopColor="#d4af37" />
                    <stop offset="100%" stopColor="#111" />
                  </linearGradient>
                </defs>
                <circle cx="200" cy="200" r="180" fill="url(#goldGlow)" />
                
                {/* Propagation Waves */}
                <circle cx="200" cy="220" r="40" fill="none" stroke="#d4af37" strokeWidth="1" strokeDasharray="3 3" opacity="0.3" className="animate-pulse" />
                <circle cx="200" cy="220" r="85" fill="none" stroke="#d4af37" strokeWidth="1" opacity="0.4" strokeDasharray="5 5" />
                <circle cx="200" cy="220" r="130" fill="none" stroke="#d4af37" strokeWidth="1.5" opacity="0.25" />
                <circle cx="200" cy="220" r="170" fill="none" stroke="#d4af37" strokeWidth="2" opacity="0.1" />
                
                {/* Connected network node lines */}
                <line x1="200" y1="220" x2="60" y2="150" stroke="#d4af37" strokeWidth="0.5" strokeDasharray="2 4" opacity="0.4" />
                <line x1="200" y1="220" x2="340" y2="180" stroke="#d4af37" strokeWidth="0.5" strokeDasharray="2 4" opacity="0.4" />
                <line x1="200" y1="220" x2="130" y2="330" stroke="#d4af37" strokeWidth="0.5" opacity="0.3" />
                <line x1="200" y1="220" x2="270" y2="330" stroke="#d4af37" strokeWidth="0.5" opacity="0.3" />

                {/* Nodes */}
                <circle cx="60" cy="150" r="6" fill="#111" stroke="#d4af37" strokeWidth="1.5" />
                <circle cx="340" cy="180" r="6" fill="#111" stroke="#d4af37" strokeWidth="1.5" />
                <circle cx="130" cy="330" r="4" fill="#111" stroke="#d4af37" strokeWidth="1" />
                <circle cx="270" cy="330" r="4" fill="#111" stroke="#d4af37" strokeWidth="1" />

                {/* Tower Legs */}
                <path d="M185,350 L215,350 L204,150 L196,150 Z" fill="url(#towerGrad)" opacity="0.9" />
                
                {/* Structural bracing */}
                <path d="M190,310 L210,310 M192,270 L208,270 M194,230 L206,230 M196,190 L204,190" stroke="#050505" strokeWidth="1.5" />
                <path d="M185,350 L208,270 M215,350 L192,270 M192,270 L204,190 M208,270 L196,190 M196,190 L200,150 M204,190 L200,150" stroke="#050505" strokeWidth="1" />

                {/* Antennas on Top */}
                <line x1="200" y1="150" x2="200" y2="125" stroke="#d4af37" strokeWidth="3" />
                <rect x="186" y="142" width="7" height="18" rx="1.5" fill="#fceabb" stroke="#d4af37" strokeWidth="0.5" transform="rotate(-12 189 151)" />
                <rect x="207" y="142" width="7" height="18" rx="1.5" fill="#fceabb" stroke="#d4af37" strokeWidth="0.5" transform="rotate(12 210 151)" />

                {/* Main sector antenna */}
                <rect x="196.5" y="132" width="7" height="22" rx="2" fill="#fff" stroke="#d4af37" strokeWidth="1" />

                {/* PowerBeam dish */}
                <path d="M174,205 Q160,215 174,225 Z" fill="#d4af37" />
                <line x1="168" y1="215" x2="195" y2="215" stroke="#d4af37" strokeWidth="1.5" />

                {/* Pulsing aviation beacon */}
                <circle cx="200" cy="122" r="5" fill="#ef4444" opacity="0.8" />
                <circle cx="200" cy="122" r="9" fill="none" stroke="#ef4444" strokeWidth="1" opacity="0.5" className="animate-ping" />
              </svg>
            </div>
          </div>
        </section>

        {/* Section 2: Tower/About Section */}
        <section id="tower" className="py-20 border-b border-[#121212]">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#d4af37]/10 border border-[#d4af37]/20 rounded-full text-[#d4af37] text-[10px] font-bold mb-4">
              <i className="fas fa-broadcast-tower" />
              <span>{ls.about_badge}</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-black text-white mb-5 leading-snug">
              {ls.about_title}
            </h2>
            <p className="text-xs sm:text-sm text-gray-400 leading-relaxed font-semibold">
              {ls.about_description}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto">
            {/* Card 1 */}
            <div className="bg-[#0b0b0b]/60 backdrop-blur-md border border-[#222] hover:border-[#d4af37]/40 p-8 rounded-3xl transition-all duration-300 group hover:translate-y-[-4px] shadow-lg text-right">
              <div className="w-12 h-12 rounded-2xl bg-amber-500/10 text-amber-500 flex items-center justify-center text-xl mb-6 mr-auto ml-0 group-hover:bg-[#d4af37] group-hover:text-black transition-all duration-300">
                <i className="fas fa-satellite-dish" />
              </div>
              <h3 className="text-lg font-black text-white mb-3 group-hover:text-[#d4af37] transition-colors">
                {ls.about_card1_title}
              </h3>
              <p className="text-xs text-gray-500 leading-relaxed font-semibold">
                {ls.about_card1_desc}
              </p>
            </div>

            {/* Card 2 */}
            <div className="bg-[#0b0b0b]/60 backdrop-blur-md border border-[#222] hover:border-[#d4af37]/40 p-8 rounded-3xl transition-all duration-300 group hover:translate-y-[-4px] shadow-lg text-right">
              <div className="w-12 h-12 rounded-2xl bg-amber-500/10 text-amber-500 flex items-center justify-center text-xl mb-6 mr-auto ml-0 group-hover:bg-[#d4af37] group-hover:text-black transition-all duration-300">
                <i className="fas fa-network-wired" />
              </div>
              <h3 className="text-lg font-black text-white mb-3 group-hover:text-[#d4af37] transition-colors">
                {ls.about_card2_title}
              </h3>
              <p className="text-xs text-gray-500 leading-relaxed font-semibold">
                {ls.about_card2_desc}
              </p>
            </div>
          </div>
        </section>

        {/* Section 3: Subscriber Section */}
        <section id="receiver" className="py-20 border-b border-[#121212]">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-green-500/10 border border-green-500/20 rounded-full text-green-400 text-[10px] font-bold mb-4">
              <i className="fas fa-house-signal" />
              <span>{ls.receiver_badge}</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-black text-white mb-5 leading-snug">
              {ls.receiver_title}
            </h2>
            <p className="text-xs sm:text-sm text-gray-400 leading-relaxed font-semibold">
              {ls.receiver_description}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto">
            {/* Card 1 */}
            <div className="bg-[#0b0b0b]/60 backdrop-blur-md border border-[#222] hover:border-green-500/40 p-8 rounded-3xl transition-all duration-300 group hover:translate-y-[-4px] shadow-lg text-right">
              <div className="w-12 h-12 rounded-2xl bg-green-500/10 text-green-500 flex items-center justify-center text-xl mb-6 mr-auto ml-0 group-hover:bg-green-500 group-hover:text-white transition-all duration-300">
                <i className="fas fa-border-all" />
              </div>
              <h3 className="text-lg font-black text-white mb-3 group-hover:text-green-400 transition-colors">
                {ls.receiver_card1_title}
              </h3>
              <p className="text-xs text-gray-500 leading-relaxed font-semibold">
                {ls.receiver_card1_desc}
              </p>
            </div>

            {/* Card 2 */}
            <div className="bg-[#0b0b0b]/60 backdrop-blur-md border border-[#222] hover:border-green-500/40 p-8 rounded-3xl transition-all duration-300 group hover:translate-y-[-4px] shadow-lg text-right">
              <div className="w-12 h-12 rounded-2xl bg-green-500/10 text-green-500 flex items-center justify-center text-xl mb-6 mr-auto ml-0 group-hover:bg-green-500 group-hover:text-white transition-all duration-300">
                <i className="fas fa-crosshairs" />
              </div>
              <h3 className="text-lg font-black text-white mb-3 group-hover:text-green-400 transition-colors">
                {ls.receiver_card2_title}
              </h3>
              <p className="text-xs text-gray-500 leading-relaxed font-semibold">
                {ls.receiver_card2_desc}
              </p>
            </div>
          </div>
        </section>

        {/* Section 4: Solar/Uptime Section */}
        <section id="uptime" className="py-20 border-b border-[#121212]">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#d4af37]/10 border border-[#d4af37]/20 rounded-full text-[#d4af37] text-[10px] font-bold mb-4">
              <i className="fas fa-solar-panel" />
              <span>{ls.uptime_badge}</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-black text-white mb-5 leading-snug">
              {ls.uptime_title}
            </h2>
            <p className="text-xs sm:text-sm text-gray-400 leading-relaxed font-semibold">
              {ls.uptime_description}
            </p>
          </div>

          <div className="max-w-4xl mx-auto bg-[#0b0b0b]/60 backdrop-blur-md border border-[#222] hover:border-[#d4af37]/35 p-8 rounded-3xl transition-all duration-300 shadow-lg text-right flex flex-col md:flex-row items-center gap-8">
            <div className="w-full md:w-2/3">
              <h3 className="text-lg font-black text-white mb-3 flex items-center gap-3">
                <i className="fas fa-battery-three-quarters text-green-500 animate-pulse" />
                <span>{ls.uptime_card_title}</span>
              </h3>
              <p className="text-xs text-gray-500 leading-relaxed font-semibold">
                {ls.uptime_card_desc}
              </p>
            </div>
            
            <div className="w-full md:w-1/3 flex flex-col gap-3">
              <div className="flex justify-between items-center text-xs font-bold">
                <span className="text-[#d4af37]">استقرار البث اللاسلكي</span>
                <span className="text-green-400">99.9%</span>
              </div>
              <div className="w-full bg-black/80 h-3.5 rounded-full overflow-hidden border border-[#222] p-[2px]">
                <div className="bg-gradient-to-r from-[#b38b1b] to-[#d4af37] h-full rounded-full w-[99.9%] animate-pulse" />
              </div>
              <div className="flex justify-between items-center text-xs font-bold mt-2">
                <span className="text-[#d4af37]">شحن الطاقة الاحتياطية</span>
                <span className="text-green-400">100%</span>
              </div>
              <div className="w-full bg-black/80 h-3.5 rounded-full overflow-hidden border border-[#222] p-[2px]">
                <div className="bg-green-500 h-full rounded-full w-full" />
              </div>
            </div>
          </div>
        </section>

        {/* Section 5: Packages Selection */}
        <section id="packages" className="py-20 border-b border-[#121212]">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="text-3xl sm:text-4xl font-black text-[#d4af37] mb-4">
              {ls.packages_title}
            </h2>
            <p className="text-xs sm:text-sm text-gray-500 font-semibold">
              {ls.packages_subtitle}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 max-w-6xl mx-auto">
            {packagesList.map((pkg: any, idx: number) => {
              const price = getPlanPrice(idx);
              
              return (
                <div 
                  key={idx} 
                  className={`bg-[#0b0b0b]/80 backdrop-blur-md p-6 rounded-3xl flex flex-col justify-between hover:scale-[1.02] transition-all duration-300 text-right group relative ${
                    pkg.popular 
                      ? 'border-2 border-[#d4af37] shadow-[0_8px_30px_rgba(212,175,55,0.15)]' 
                      : 'border border-[#222] hover:border-[#d4af37]/30'
                  }`}
                >
                  {pkg.popular && (
                    <div className="absolute top-4 left-4 bg-[#d4af37] text-black text-[9px] font-black px-2.5 py-0.5 rounded-md shadow-lg">
                      الأكثر طلباً
                    </div>
                  )}

                  <div>
                    <span className={`text-[9px] font-bold px-2 py-0.5 rounded-md ${
                      pkg.popular ? 'bg-[#d4af37]/20 text-[#d4af37]' : 'bg-gray-800 text-gray-300'
                    }`}>
                      {pkg.name}
                    </span>
                    
                    <h3 className="text-3xl font-black text-white mt-4 mb-1">
                      {pkg.speed}
                    </h3>
                    
                    <p className="text-[10px] text-gray-500 mb-5 font-semibold">
                      {pkg.desc}
                    </p>

                    {/* Features list */}
                    <ul className="text-[11px] text-gray-400 space-y-2.5 mb-8 font-semibold">
                      {String(pkg.features || '').split(',').map((feat: string, fIdx: number) => (
                        <li key={fIdx} className="flex items-center justify-end gap-2">
                          <span>{feat.trim()}</span>
                          <i className={`fas fa-check text-xs ${pkg.popular ? 'text-[#d4af37]' : 'text-green-500'}`} />
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    {/* Price display */}
                    <div className="border-t border-[#1a1a1a] pt-4 mb-4 text-center">
                      <span className="text-2xl font-black text-[#d4af37]">
                        {price > 0 ? price.toLocaleString('ar-SY') : '—'}
                      </span>
                      <span className="text-[10px] text-gray-500 font-bold mr-1">
                        ل.س / شهرياً
                      </span>
                    </div>

                    <a
                      href={`https://wa.me/${adminPhone.replace('+', '')}?text=${encodeURIComponent(pkg.whatsapp_msg)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`w-full py-3 block text-center font-black text-xs rounded-xl transition-all cursor-pointer ${
                        pkg.popular 
                          ? 'bg-gradient-to-r from-[#b38b1b] to-[#d4af37] text-black shadow-[0_4px_12px_rgba(212,175,55,0.25)] hover:from-[#d4af37] hover:to-[#b38b1b]' 
                          : 'bg-[#151515] hover:bg-[#d4af37] text-[#d4af37] hover:text-black border border-[#222] hover:border-black'
                      }`}
                    >
                      طلب تركيب الباقة
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Section 6: Contact details */}
        <section id="contact" className="py-20 max-w-4xl mx-auto">
          <div className="bg-[#0b0b0b]/60 backdrop-blur-md border border-[#222] p-8 sm:p-10 rounded-3xl shadow-2xl text-right">
            <h2 className="text-2xl sm:text-3xl font-black text-[#d4af37] mb-3">
              {ls.contact_title}
            </h2>
            <p className="text-xs text-gray-500 leading-relaxed font-semibold mb-10">
              {ls.contact_description}
            </p>

            <div className="space-y-4">
              {/* Voice call card */}
              <a 
                href={`tel:${contactPhone}`} 
                className="bg-[#050505]/80 border border-[#1a1a1a] hover:border-[#d4af37]/40 p-4 rounded-2xl flex items-center gap-4 justify-between group transition-all"
              >
                <div className="text-left font-bold text-sm text-[#eee] group-hover:text-[#d4af37] dir-ltr transition-colors">
                  {contactPhoneDisplay}
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <h4 className="text-[11px] font-bold text-white">اتصال هاتفي مباشر</h4>
                    <p className="text-[9px] text-gray-500">للاستفسار السريع والدعم</p>
                  </div>
                  <div className="w-9 h-9 rounded-lg bg-amber-500/10 text-amber-500 flex items-center justify-center text-sm group-hover:bg-[#d4af37] group-hover:text-black transition-all">
                    <i className="fas fa-phone-alt" />
                  </div>
                </div>
              </a>

              {/* WhatsApp chat card */}
              <a 
                href={`https://wa.me/${contactPhone.replace('+', '')}?text=${encodeURIComponent('مرحباً شبكة غزلان نت')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="bg-[#050505]/80 border border-[#1a1a1a] hover:border-green-500/40 p-4 rounded-2xl flex items-center gap-4 justify-between group transition-all"
              >
                <div className="text-left font-bold text-xs text-green-400 group-hover:text-green-300 transition-colors">
                  انقر لبدء المحادثة
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <h4 className="text-[11px] font-bold text-white">واتساب (WhatsApp)</h4>
                    <p className="text-[9px] text-gray-500">تواصل كتابي سريع ومباشر</p>
                  </div>
                  <div className="w-9 h-9 rounded-lg bg-green-500/10 text-green-500 flex items-center justify-center text-sm group-hover:bg-green-500 group-hover:text-white transition-all">
                    <i className="fab fa-whatsapp" />
                  </div>
                </div>
              </a>

              {/* Central Main Location card */}
              <div className="bg-[#050505]/80 border border-[#1a1a1a] p-4 rounded-2xl flex items-center gap-4 justify-end">
                <div className="text-right ml-4">
                  <h4 className="text-[11px] font-bold text-white">العنوان والمركز الرئيسي</h4>
                  <p className="text-[9px] text-gray-500">{ls.contact_address}</p>
                </div>
                <div className="w-9 h-9 rounded-lg bg-blue-500/10 text-blue-500 flex items-center justify-center text-sm">
                  <i className="fas fa-map-marker-alt" />
                </div>
              </div>
            </div>
          </div>
        </section>

      </main>

      {/* Footer */}
      <footer className="border-t border-[#121212] bg-[#030303] py-8 text-[10px] text-gray-600 font-bold relative z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row justify-between items-center gap-4">
          <p>© 2026 غزلان نت. جميع الحقوق محفوظة.</p>
          <div className="flex gap-4">
            <Link href="/login" className="hover:text-white transition-colors">لوحة تحكم النظام</Link>
          </div>
        </div>
      </footer>

    </div>
  );
}
