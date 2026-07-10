'use client';

import { useEffect, useState } from 'react';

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

export default function AdminSettings() {
  const [activeTab, setActiveTab] = useState<'system' | 'landing' | 'app' | 'password'>('system');
  const [form, setForm] = useState({
    admin_phone: '',
    plan_2m_price: 15000,
    plan_4m_price: 20000,
    plan_6m_price: 25000,
    plan_8m_price: 30000,
    plan_16m_price: 50000,
    plan_24m_price: 70000,
    plan_30m_price: 30000,
    plan_60m_price: 50000,
    plan_120m_price: 80000,
    mikrotik_host: '192.168.1.121',
    mikrotik_user: 'admin',
    mikrotik_pass: '123456',
    mikrotik_port: 8728,
    whatsapp_gateway_url: '',
    whatsapp_gateway_token: '',
    landing_settings: defaultLandingSettings,
    app_update_url: 'https://ghzlan.net/ghazlan-net.apk',
    app_force_update: 0,
    app_min_version: 1,
    app_maintenance_mode: 0,
    app_maintenance_message: '',
  });
  const [msg, setMsg] = useState('');

  const [appStats, setAppStats] = useState({
    total_devices: 0,
    unique_users: 0,
    by_role: {
      subscriber: 0,
      agent: 0,
      employee: 0,
      admin: 0
    }
  });

  // Password change state
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [passMsg, setPassMsg] = useState('');
  const [passError, setPassError] = useState('');

  useEffect(() => {
    fetch('/api/settings').then(r => r.json()).then(data => {
      if (data.settings) {
        setForm(prev => ({ 
          ...prev, 
          ...data.settings,
          landing_settings: data.settings.landing_settings || defaultLandingSettings
        }));
      }
    });
  }, []);

  useEffect(() => {
    if (activeTab === 'app') {
      fetch('/api/admin/app-stats')
        .then(r => r.json())
        .then(data => {
          if (data && !data.error) {
            setAppStats(data);
          }
        })
        .catch(err => console.error(err));
    }
  }, [activeTab]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    setMsg(data.success ? '✅ تم حفظ الإعدادات' : '❌ حدث خطأ');
    setTimeout(() => setMsg(''), 3000);
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPassMsg('');
    setPassError('');

    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPassError('❌ كلمات المرور الجديدة غير متطابقة');
      return;
    }

    if (passwordForm.newPassword.length < 6) {
      setPassError('❌ كلمة المرور الجديدة يجب أن تكون 6 أحرف على الأقل');
      return;
    }

    try {
      const res = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          currentPassword: passwordForm.currentPassword,
          newPassword: passwordForm.newPassword
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setPassMsg('✅ تم تغيير كلمة المرور بنجاح');
        setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      } else {
        setPassError(`❌ ${data.error || 'حدث خطأ ما'}`);
      }
    } catch (err) {
      setPassError('❌ حدث خطأ في الاتصال بالخادم');
    }
  };

  const updateLandingField = (key: string, value: any) => {
    setForm(prev => ({
      ...prev,
      landing_settings: {
        ...prev.landing_settings,
        [key]: value
      }
    }));
  };

  const updatePackageField = (index: number, key: string, value: any) => {
    setForm(prev => {
      const newList = [...(prev.landing_settings?.packages_list || [])];
      newList[index] = { ...newList[index], [key]: value };
      return {
        ...prev,
        landing_settings: {
          ...prev.landing_settings,
          packages_list: newList
        }
      };
    });
  };

  const plans = [
    { key: 'plan_2m_price', label: 'باقة 2 ميجا' },
    { key: 'plan_4m_price', label: 'باقة 4 ميجا' },
    { key: 'plan_6m_price', label: 'باقة 6 ميجا' },
    { key: 'plan_8m_price', label: 'باقة 8 ميجا' },
    { key: 'plan_16m_price', label: 'باقة 16 ميجا' },
    { key: 'plan_24m_price', label: 'باقة 24 ميجا' },
    { key: 'plan_30m_price', label: 'باقة 30 ميجا' },
    { key: 'plan_60m_price', label: 'باقة 60 ميجا' },
    { key: 'plan_120m_price', label: 'باقة 120 ميجا' },
  ];

  const ls = form.landing_settings || defaultLandingSettings;

  return (
    <div className="pb-12 text-right">
      <h2 className="text-xl sm:text-2xl font-black text-[#d4af37] mb-6">إعدادات النظام والصفحة الرئيسية</h2>

      {msg && (
        <div style={{ padding: 12, marginBottom: 15, borderRadius: 10, background: msg.includes('✅') ? 'rgba(34,197,94,0.1)' : 'rgba(239,68,68,0.1)', color: msg.includes('✅') ? '#22c55e' : '#ef4444', textAlign: 'center', fontWeight: 700 }}>
          {msg}
        </div>
      )}

      {/* Responsive Tabs Navigation */}
      <div className="flex flex-wrap gap-2 sm:gap-4 mb-6 border-b border-[#222] pb-2.5">
        <button
          type="button"
          onClick={() => setActiveTab('system')}
          className={`py-2 px-4 text-sm font-bold transition-all border-b-2 cursor-pointer ${
            activeTab === 'system' ? 'text-[#d4af37] border-[#d4af37]' : 'text-gray-500 border-transparent hover:text-white'
          }`}
        >
          📶 إعدادات النظام
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('landing')}
          className={`py-2 px-4 text-sm font-bold transition-all border-b-2 cursor-pointer ${
            activeTab === 'landing' ? 'text-[#d4af37] border-[#d4af37]' : 'text-gray-500 border-transparent hover:text-white'
          }`}
        >
          🖥️ محرر الصفحة الرئيسية
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('app')}
          className={`py-2 px-4 text-sm font-bold transition-all border-b-2 cursor-pointer ${
            activeTab === 'app' ? 'text-[#d4af37] border-[#d4af37]' : 'text-gray-500 border-transparent hover:text-white'
          }`}
        >
          📱 إعدادات تطبيق الجوال
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('password')}
          className={`py-2 px-4 text-sm font-bold transition-all border-b-2 cursor-pointer ${
            activeTab === 'password' ? 'text-[#d4af37] border-[#d4af37]' : 'text-gray-500 border-transparent hover:text-white'
          }`}
        >
          🔒 تغيير كلمة المرور
        </button>
      </div>

      {activeTab !== 'password' ? (
        <form onSubmit={handleSubmit} className="space-y-6">
        {activeTab === 'system' && (
          <div className="space-y-6">
            <div className="bg-[#111] border border-[#222] rounded-2xl p-4 sm:p-6 shadow-lg">
              <h3 className="text-base sm:text-lg font-black text-[#d4af37] mb-4">📱 معلومات التواصل</h3>
              <div className="w-full max-w-md">
                <label className="text-gray-500 text-xs block mb-1">رقم هاتف الإدارة (واتساب)</label>
                <input className="input-field" value={form.admin_phone} onChange={e => setForm({ ...form, admin_phone: e.target.value })} placeholder="مثال: 0966655202" />
              </div>
            </div>

            <div className="bg-[#111] border border-[#222] rounded-2xl p-4 sm:p-6 shadow-lg">
              <h3 className="text-base sm:text-lg font-black text-[#d4af37] mb-4">💬 إعدادات بوابة الواتساب</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-gray-500 text-xs block mb-1">رابط البوابة (API URL)</label>
                  <input className="input-field" value={form.whatsapp_gateway_url} onChange={e => setForm({ ...form, whatsapp_gateway_url: e.target.value })} placeholder="https://api.whatsapp.com/send" />
                </div>
                <div>
                  <label className="text-gray-500 text-xs block mb-1">رمز الوصول (Token)</label>
                  <input className="input-field" type="password" value={form.whatsapp_gateway_token} onChange={e => setForm({ ...form, whatsapp_gateway_token: e.target.value })} placeholder="Token" />
                </div>
              </div>
            </div>

            <div className="bg-[#111] border border-[#222] rounded-2xl p-4 sm:p-6 shadow-lg">
              <h3 className="text-base sm:text-lg font-black text-[#d4af37] mb-4">📶 أسعار الباقات</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                {plans.map(p => (
                  <div key={p.key}>
                    <label className="text-gray-500 text-xs block mb-1">{p.label}</label>
                    <input className="input-field" type="number" value={(form as any)[p.key]} onChange={e => setForm({ ...form, [p.key]: parseInt(e.target.value) || 0 })} />
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-[#111] border border-[#222] rounded-2xl p-4 sm:p-6 shadow-lg">
              <h3 className="text-base sm:text-lg font-black text-[#d4af37] mb-4">🔌 إعدادات المايكروتيك</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-gray-500 text-xs block mb-1">IP السيرفر</label>
                  <input className="input-field" value={form.mikrotik_host} onChange={e => setForm({ ...form, mikrotik_host: e.target.value })} placeholder="192.168.1.121" />
                </div>
                <div>
                  <label className="text-gray-500 text-xs block mb-1">المنفذ (Port)</label>
                  <input className="input-field" type="number" value={form.mikrotik_port} onChange={e => setForm({ ...form, mikrotik_port: parseInt(e.target.value) || 8728 })} />
                </div>
                <div>
                  <label className="text-gray-500 text-xs block mb-1">اسم المستخدم</label>
                  <input className="input-field" value={form.mikrotik_user} onChange={e => setForm({ ...form, mikrotik_user: e.target.value })} placeholder="admin" />
                </div>
                <div>
                  <label className="text-gray-500 text-xs block mb-1">كلمة المرور</label>
                  <input className="input-field" type="password" value={form.mikrotik_pass} onChange={e => setForm({ ...form, mikrotik_pass: e.target.value })} placeholder="••••••" />
                </div>
              </div>
            </div>

            <div className="bg-[#111] border border-[#222] rounded-2xl p-4 sm:p-6 shadow-lg">
              <h3 className="text-base sm:text-lg font-black text-[#d4af37] mb-4">💾 النسخ الاحتياطي لقاعدة البيانات</h3>
              <p className="text-gray-400 text-xs mb-4">قم بتنزيل نسخة احتياطية كاملة من قاعدة بيانات النظام (ملف SQL) لاسترجاعها أو نقلها لجهاز آخر.</p>
              <button
                type="button"
                onClick={() => {
                  window.location.href = '/api/admin/backup';
                }}
                className="btn-gold px-6 py-2.5 border-none rounded-xl cursor-pointer font-black text-sm shadow-[0_4px_15px_rgba(212,175,55,0.15)]"
              >
                <i className="fas fa-download" /> تحميل نسخة احتياطية (SQL)
              </button>
            </div>
          </div>
        )}

        {activeTab === 'landing' && (
          <div className="space-y-6">
            {/* Hero / Welcome Section */}
            <div className="bg-[#111] border border-[#222] rounded-2xl p-4 sm:p-6 shadow-lg">
              <h3 className="text-base sm:text-lg font-black text-[#d4af37] mb-4">👋 قسم الترحيب الرئيسي (Hero)</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="text-gray-500 text-xs block mb-1">العنوان الفرعي (Subtitle)</label>
                  <input className="input-field" value={ls.hero_subtitle || ''} onChange={e => updateLandingField('hero_subtitle', e.target.value)} />
                </div>
                <div>
                  <label className="text-gray-500 text-xs block mb-1">العنوان الرئيسي (Title)</label>
                  <input className="input-field" value={ls.hero_title || ''} onChange={e => updateLandingField('hero_title', e.target.value)} />
                </div>
              </div>
              <div className="mb-4">
                <label className="text-gray-500 text-xs block mb-1">الوصف الرئيسي</label>
                <textarea className="input-field min-h-[80px] resize-y" value={ls.hero_description || ''} onChange={e => updateLandingField('hero_description', e.target.value)} />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                <div>
                  <label className="text-gray-500 text-xs block mb-1">نص زر الواتساب</label>
                  <input className="input-field" value={ls.hero_cta_whatsapp_text || ''} onChange={e => updateLandingField('hero_cta_whatsapp_text', e.target.value)} />
                </div>
                <div>
                  <label className="text-gray-500 text-xs block mb-1">رسالة الواتساب التلقائية</label>
                  <input className="input-field" value={ls.hero_cta_whatsapp_msg || ''} onChange={e => updateLandingField('hero_cta_whatsapp_msg', e.target.value)} />
                </div>
                <div>
                  <label className="text-gray-500 text-xs block mb-1">نص زر تصفح الباقات</label>
                  <input className="input-field" value={ls.hero_cta_packages_text || ''} onChange={e => updateLandingField('hero_cta_packages_text', e.target.value)} />
                </div>
              </div>
            </div>

            {/* About / Tower Section */}
            <div className="bg-[#111] border border-[#222] rounded-2xl p-4 sm:p-6 shadow-lg">
              <h3 className="text-base sm:text-lg font-black text-[#d4af37] mb-4">📡 قسم برج البث (About/Tower)</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="text-gray-500 text-xs block mb-1">شارة القسم (Badge)</label>
                  <input className="input-field" value={ls.about_badge || ''} onChange={e => updateLandingField('about_badge', e.target.value)} />
                </div>
                <div>
                  <label className="text-gray-500 text-xs block mb-1">العنوان الرئيسي للقسم</label>
                  <input className="input-field" value={ls.about_title || ''} onChange={e => updateLandingField('about_title', e.target.value)} />
                </div>
              </div>
              <div className="mb-4">
                <label className="text-gray-500 text-xs block mb-1">الوصف التفصيلي</label>
                <textarea className="input-field min-h-[80px] resize-y" value={ls.about_description || ''} onChange={e => updateLandingField('about_description', e.target.value)} />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-[#080808] border border-[#222] p-4 rounded-xl">
                  <h4 className="text-[#d4af37] font-bold text-sm mb-3">الكرت الأول (صحون الباور بيم)</h4>
                  <label className="text-gray-500 text-xs block mb-1">عنوان الكرت</label>
                  <input className="input-field mb-3" value={ls.about_card1_title || ''} onChange={e => updateLandingField('about_card1_title', e.target.value)} />
                  <label className="text-gray-500 text-xs block mb-1">وصف الكرت</label>
                  <textarea className="input-field min-h-[60px] resize-y" value={ls.about_card1_desc || ''} onChange={e => updateLandingField('about_card1_desc', e.target.value)} />
                </div>
                <div className="bg-[#080808] border border-[#222] p-4 rounded-xl">
                  <h4 className="text-[#d4af37] font-bold text-sm mb-3">الكرت الثاني (سكترات قطاعية)</h4>
                  <label className="text-gray-500 text-xs block mb-1">عنوان الكرت</label>
                  <input className="input-field mb-3" value={ls.about_card2_title || ''} onChange={e => updateLandingField('about_card2_title', e.target.value)} />
                  <label className="text-gray-500 text-xs block mb-1">وصف الكرت</label>
                  <textarea className="input-field min-h-[60px] resize-y" value={ls.about_card2_desc || ''} onChange={e => updateLandingField('about_card2_desc', e.target.value)} />
                </div>
              </div>
            </div>

            {/* Receiver Section */}
            <div className="bg-[#111] border border-[#222] rounded-2xl p-4 sm:p-6 shadow-lg">
              <h3 className="text-base sm:text-lg font-black text-[#d4af37] mb-4">🏠 قسم أجهزة الاستقبال عند المشتركين</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="text-gray-500 text-xs block mb-1">شارة القسم (Badge)</label>
                  <input className="input-field" value={ls.receiver_badge || ''} onChange={e => updateLandingField('receiver_badge', e.target.value)} />
                </div>
                <div>
                  <label className="text-gray-500 text-xs block mb-1">العنوان الرئيسي للقسم</label>
                  <input className="input-field" value={ls.receiver_title || ''} onChange={e => updateLandingField('receiver_title', e.target.value)} />
                </div>
              </div>
              <div className="mb-4">
                <label className="text-gray-500 text-xs block mb-1">الوصف التفصيلي</label>
                <textarea className="input-field min-h-[80px] resize-y" value={ls.receiver_description || ''} onChange={e => updateLandingField('receiver_description', e.target.value)} />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-[#080808] border border-[#222] p-4 rounded-xl">
                  <h4 className="text-[#d4af37] font-bold text-sm mb-3">الكرت الأول (العاكس الشبكي)</h4>
                  <label className="text-gray-500 text-xs block mb-1">عنوان الكرت</label>
                  <input className="input-field mb-3" value={ls.receiver_card1_title || ''} onChange={e => updateLandingField('receiver_card1_title', e.target.value)} />
                  <label className="text-gray-500 text-xs block mb-1">وصف الكرت</label>
                  <textarea className="input-field min-h-[60px] resize-y" value={ls.receiver_card1_desc || ''} onChange={e => updateLandingField('receiver_card1_desc', e.target.value)} />
                </div>
                <div className="bg-[#080808] border border-[#222] p-4 rounded-xl">
                  <h4 className="text-[#d4af37] font-bold text-sm mb-3">الكرت الثاني (توجيه ذكي)</h4>
                  <label className="text-gray-500 text-xs block mb-1">عنوان الكرت</label>
                  <input className="input-field mb-3" value={ls.receiver_card2_title || ''} onChange={e => updateLandingField('receiver_card2_title', e.target.value)} />
                  <label className="text-gray-500 text-xs block mb-1">وصف الكرت</label>
                  <textarea className="input-field min-h-[60px] resize-y" value={ls.receiver_card2_desc || ''} onChange={e => updateLandingField('receiver_card2_desc', e.target.value)} />
                </div>
              </div>
            </div>

            {/* Uptime Section */}
            <div className="bg-[#111] border border-[#222] rounded-2xl p-4 sm:p-6 shadow-lg">
              <h3 className="text-base sm:text-lg font-black text-[#d4af37] mb-4">⚡ قسم استدامة الخدمة والطاقة الشمسية</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="text-gray-500 text-xs block mb-1">شارة القسم (Badge)</label>
                  <input className="input-field" value={ls.uptime_badge || ''} onChange={e => updateLandingField('uptime_badge', e.target.value)} />
                </div>
                <div>
                  <label className="text-gray-500 text-xs block mb-1">العنوان الرئيسي للقسم</label>
                  <input className="input-field" value={ls.uptime_title || ''} onChange={e => updateLandingField('uptime_title', e.target.value)} />
                </div>
              </div>
              <div className="mb-4">
                <label className="text-gray-500 text-xs block mb-1">الوصف التفصيلي</label>
                <textarea className="input-field min-h-[80px] resize-y" value={ls.uptime_description || ''} onChange={e => updateLandingField('uptime_description', e.target.value)} />
              </div>
              <div className="bg-[#080808] border border-[#222] p-4 rounded-xl max-w-md">
                <h4 className="text-[#d4af37] font-bold text-sm mb-3">كرت الطاقة البديلة</h4>
                <label className="text-gray-500 text-xs block mb-1">عنوان الكرت</label>
                <input className="input-field mb-3" value={ls.uptime_card_title || ''} onChange={e => updateLandingField('uptime_card_title', e.target.value)} />
                <label className="text-gray-500 text-xs block mb-1">وصف الكرت</label>
                <textarea className="input-field min-h-[60px] resize-y" value={ls.uptime_card_desc || ''} onChange={e => updateLandingField('uptime_card_desc', e.target.value)} />
              </div>
            </div>

            {/* Packages Section */}
            <div className="bg-[#111] border border-[#222] rounded-2xl p-4 sm:p-6 shadow-lg">
              <h3 className="text-base sm:text-lg font-black text-[#d4af37] mb-4">📦 قسم باقات الاشتراك</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-5">
                <div>
                  <label className="text-gray-500 text-xs block mb-1">العنوان الفرعي للقسم</label>
                  <input className="input-field" value={ls.packages_subtitle || ''} onChange={e => updateLandingField('packages_subtitle', e.target.value)} />
                </div>
                <div>
                  <label className="text-gray-500 text-xs block mb-1">العنوان الرئيسي للقسم</label>
                  <input className="input-field" value={ls.packages_title || ''} onChange={e => updateLandingField('packages_title', e.target.value)} />
                </div>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {(ls.packages_list || []).map((pkg: any, idx: number) => (
                  <div key={idx} className={`bg-[#080808] p-4 rounded-2xl border transition-all ${pkg.popular ? 'border-[#d4af37]' : 'border-[#222]'}`}>
                    <div className="flex justify-between items-center mb-3">
                      <h4 className="text-[#d4af37] font-black text-sm">الباقة {idx + 1}: {pkg.name}</h4>
                      <label className="text-gray-300 text-xs cursor-pointer flex items-center gap-1.5 select-none">
                        <input type="checkbox" checked={!!pkg.popular} onChange={e => updatePackageField(idx, 'popular', e.target.checked)} className="accent-[#d4af37]" />
                        الأكثر طلباً؟
                      </label>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-2">
                      <div>
                        <label className="text-gray-500 text-[10px] block mb-0.5">سرعة الباقة المعروضة</label>
                        <input className="input-field text-xs h-9" value={pkg.speed || ''} onChange={e => updatePackageField(idx, 'speed', e.target.value)} />
                      </div>
                      <div>
                        <label className="text-gray-500 text-[10px] block mb-0.5">اسم الباقة</label>
                        <input className="input-field text-xs h-9" value={pkg.name || ''} onChange={e => updatePackageField(idx, 'name', e.target.value)} />
                      </div>
                    </div>
                    <div className="mb-2">
                      <label className="text-gray-500 text-[10px] block mb-0.5">وصف الباقة</label>
                      <input className="input-field text-xs h-9" value={pkg.desc || ''} onChange={e => updatePackageField(idx, 'desc', e.target.value)} />
                    </div>
                    <div className="mb-2">
                      <label className="text-gray-500 text-[10px] block mb-0.5">ميزات الباقة (مفصولة بفاصلة ,)</label>
                      <input className="input-field text-xs h-9" value={pkg.features || ''} onChange={e => updatePackageField(idx, 'features', e.target.value)} placeholder="مثال: ميزة 1, ميزة 2" />
                    </div>
                    <div>
                      <label className="text-gray-500 text-[10px] block mb-0.5">رسالة الواتساب عند الطلب</label>
                      <input className="input-field text-xs h-9" value={pkg.whatsapp_msg || ''} onChange={e => updatePackageField(idx, 'whatsapp_msg', e.target.value)} />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Contact Section */}
            <div className="bg-[#111] border border-[#222] rounded-2xl p-4 sm:p-6 shadow-lg">
              <h3 className="text-base sm:text-lg font-black text-[#d4af37] mb-4">📞 قسم اتصل بنا</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="text-gray-500 text-xs block mb-1">وصف القسم</label>
                  <input className="input-field" value={ls.contact_description || ''} onChange={e => updateLandingField('contact_description', e.target.value)} />
                </div>
                <div>
                  <label className="text-gray-500 text-xs block mb-1">العنوان الرئيسي للقسم</label>
                  <input className="input-field" value={ls.contact_title || ''} onChange={e => updateLandingField('contact_title', e.target.value)} />
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="text-gray-500 text-xs block mb-1">رقم هاتف الاتصال المعروض</label>
                  <input className="input-field" value={ls.contact_phone_display || ''} onChange={e => updateLandingField('contact_phone_display', e.target.value)} placeholder="مثال: 0935 889 123" />
                </div>
                <div>
                  <label className="text-gray-500 text-xs block mb-1">رقم الهاتف للواتساب وللرابط (مع رمز البلد)</label>
                  <input className="input-field" value={ls.contact_phone_number || ''} onChange={e => updateLandingField('contact_phone_number', e.target.value)} placeholder="مثال: +963935889123" />
                </div>
              </div>
              <div>
                <label className="text-gray-500 text-xs block mb-1">العنوان الرئيسي للمركز</label>
                <input className="input-field" value={ls.contact_address || ''} onChange={e => updateLandingField('contact_address', e.target.value)} placeholder="مثال: سوريا، ريف دمشق، الغزلانية - الشارع العام" />
              </div>
            </div>
          </div>
        )}

        {activeTab === 'app' && (
          <div className="space-y-6">
            {/* App Statistics Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-[#111] border border-[#222] rounded-2xl p-4 flex flex-col justify-between shadow-lg">
                <span className="text-gray-400 text-xs font-bold">📱 إجمالي الأجهزة المنزلة</span>
                <h2 className="text-[#d4af37] text-2xl font-black mt-2">{appStats.total_devices} جهاز</h2>
              </div>
              <div className="bg-[#111] border border-[#222] rounded-2xl p-4 flex flex-col justify-between shadow-lg">
                <span className="text-gray-400 text-xs font-bold">👤 مستخدمين نشطين للتطبيق</span>
                <h2 className="text-[#d4af37] text-2xl font-black mt-2">{appStats.unique_users} مستخدم</h2>
              </div>
              <div className="bg-[#111] border border-[#222] rounded-2xl p-4 flex flex-col justify-between shadow-lg">
                <span className="text-gray-400 text-xs font-bold">👥 هواتف المشتركين</span>
                <h2 className="text-[#22c55e] text-2xl font-black mt-2">{appStats.by_role.subscriber} جهاز</h2>
              </div>
              <div className="bg-[#111] border border-[#222] rounded-2xl p-4 flex flex-col justify-between shadow-lg">
                <span className="text-gray-400 text-xs font-bold">💼 هواتف الوكلاء</span>
                <h2 className="text-[#3b82f6] text-2xl font-black mt-2">{appStats.by_role.agent} جهاز</h2>
              </div>
            </div>

            <div className="bg-[#111] border border-[#222] rounded-2xl p-4 sm:p-6 shadow-lg">
              <h3 className="text-base sm:text-lg font-black text-[#d4af37] mb-4">🚀 تحديثات التطبيق (App Updates)</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-gray-500 text-xs block mb-1">رابط تحميل التحديث (APK URL)</label>
                  <input 
                    className="input-field" 
                    value={form.app_update_url || ''} 
                    onChange={e => setForm({ ...form, app_update_url: e.target.value })} 
                    placeholder="https://ghzlan.net/ghazlan-net.apk" 
                  />
                </div>
                <div>
                  <label className="text-gray-500 text-xs block mb-1">أدنى رقم إصدار مطلوب (Min Version Code)</label>
                  <input 
                    className="input-field" 
                    type="number" 
                    value={form.app_min_version || 1} 
                    onChange={e => setForm({ ...form, app_min_version: parseInt(e.target.value) || 1 })} 
                  />
                </div>
              </div>
              <div className="mt-4">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input 
                    type="checkbox" 
                    checked={!!form.app_force_update} 
                    onChange={e => setForm({ ...form, app_force_update: e.target.checked ? 1 : 0 })} 
                    className="w-4 h-4 accent-[#d4af37]"
                  />
                  <span className="text-[#fff] text-sm font-bold">إجبار المستخدم على التحديث (لا يمكن تخطي الحوار)</span>
                </label>
              </div>
            </div>

            <div className="bg-[#111] border border-[#222] rounded-2xl p-4 sm:p-6 shadow-lg">
              <h3 className="text-base sm:text-lg font-black text-[#d4af37] mb-4">🛠️ وضع الصيانة للتطبيق (App Maintenance Mode)</h3>
              <div className="mb-4">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input 
                    type="checkbox" 
                    checked={!!form.app_maintenance_mode} 
                    onChange={e => setForm({ ...form, app_maintenance_mode: e.target.checked ? 1 : 0 })} 
                    className="w-4 h-4 accent-[#d4af37]"
                  />
                  <span className="text-[#fff] text-sm font-bold">تفعيل وضع الصيانة (سيتم حجب واجهات التطبيق عن جميع المستخدمين)</span>
                </label>
              </div>
              <div>
                <label className="text-gray-500 text-xs block mb-1">رسالة وضع الصيانة</label>
                <textarea 
                  className="input-field min-h-[100px] resize-y" 
                  value={form.app_maintenance_message || ''} 
                  onChange={e => setForm({ ...form, app_maintenance_message: e.target.value })} 
                  placeholder="نحن نقوم بأعمال صيانة دورية لتحسين سرعة وجودة الخدمة، سنعود قريباً."
                />
              </div>
            </div>
          </div>
        )}

        <button type="submit" className="btn-gold w-full sm:w-auto px-10 py-3.5 border-none rounded-xl cursor-pointer font-black text-sm shadow-[0_4px_15px_rgba(212,175,55,0.2)]">
          <i className="fas fa-save" /> حفظ الإعدادات
        </button>
      </form>
      ) : (
        <form onSubmit={handlePasswordSubmit} className="space-y-6 max-w-md bg-[#111] border border-[#222] rounded-2xl p-4 sm:p-6 shadow-lg">
          <h3 className="text-base sm:text-lg font-black text-[#d4af37] mb-4">🔒 تغيير كلمة مرور الحساب الإداري</h3>
          
          {passMsg && (
            <div style={{ padding: 12, marginBottom: 15, borderRadius: 10, background: 'rgba(34,197,94,0.1)', color: '#22c55e', fontWeight: 700, textAlign: 'center' }}>
              {passMsg}
            </div>
          )}
          
          {passError && (
            <div style={{ padding: 12, marginBottom: 15, borderRadius: 10, background: 'rgba(239,68,68,0.1)', color: '#ef4444', fontWeight: 700, textAlign: 'center' }}>
              {passError}
            </div>
          )}

          <div>
            <label className="text-gray-500 text-xs block mb-1">كلمة المرور الحالية</label>
            <input className="input-field" type="password" value={passwordForm.currentPassword} onChange={e => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })} required />
          </div>

          <div>
            <label className="text-gray-500 text-xs block mb-1">كلمة المرور الجديدة</label>
            <input className="input-field" type="password" value={passwordForm.newPassword} onChange={e => setPasswordForm({ ...passwordForm, newPassword: e.target.value })} required />
          </div>

          <div>
            <label className="text-gray-500 text-xs block mb-1">تأكيد كلمة المرور الجديدة</label>
            <input className="input-field" type="password" value={passwordForm.confirmPassword} onChange={e => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })} required />
          </div>

          <button type="submit" className="btn-gold w-full px-6 py-3 border-none rounded-xl cursor-pointer font-black text-sm shadow-[0_4px_15px_rgba(212,175,55,0.2)]">
            <i className="fas fa-key" /> تحديث كلمة المرور
          </button>
        </form>
      )}
    </div>
  );
}
