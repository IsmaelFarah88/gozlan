'use client';

import { useEffect, useState, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';

interface Subscriber {
  id: number;
  username: string;
  fullname: string;
  phone: string;
  national_id: string;
  expiry_date: string;
  plan_name: string;
  price: number;
  status: string;
  connection_type: string;
  remaining_debt: number;
  server_name?: string;
  agent_name?: string;
  notes?: string;
  created_at?: string;
  national_id_front?: string;
  national_id_back?: string;
}

function PrintSubscribersContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [subscribers, setSubscribers] = useState<Subscriber[]>([]);
  const [loading, setLoading] = useState(true);

  const search = searchParams.get('search') || '';
  const isRunNet = searchParams.get('is_run_net') || '';
  const serverId = searchParams.get('server_id') || '';

  useEffect(() => {
    let url = `/api/subscribers?search=${encodeURIComponent(search)}`;
    if (isRunNet !== '') url += `&is_run_net=${isRunNet}`;
    if (serverId !== '') url += `&server_id=${serverId}`;

    fetch(url)
      .then((r) => r.json())
      .then((data) => {
        setSubscribers(data.subscribers || []);
        setLoading(false);
      })
      .catch((err) => {
        console.error(err);
        setLoading(false);
      });
  }, [search, isRunNet, serverId]);

  useEffect(() => {
    if (!loading && subscribers.length > 0) {
      const timer = setTimeout(() => {
        window.print();
      }, 1500);
      return () => clearTimeout(timer);
    }
  }, [loading, subscribers]);

  if (loading) {
    return (
      <div style={{ padding: 40, textAlign: 'center', direction: 'rtl', fontFamily: 'Cairo, Tahoma, sans-serif' }}>
        جاري تحميل العقود وتجهيزها للطباعة...
      </div>
    );
  }

  if (subscribers.length === 0) {
    return (
      <div style={{ padding: 40, textAlign: 'center', direction: 'rtl', fontFamily: 'Cairo, Tahoma, sans-serif', background: '#fff', minHeight: '100vh' }}>
        <h2>لا يوجد مشتركين مطابقين لمعايير التصفية المحددة.</h2>
        <button className="no-print" onClick={() => router.back()} style={{ marginTop: '20px', padding: '10px 20px', background: '#d4af37', border: 'none', borderRadius: '5px', cursor: 'pointer' }}>
          رجوع للخلف
        </button>
      </div>
    );
  }

  return (
    <div style={{ direction: 'rtl', fontFamily: 'Cairo, Tahoma, Arial, sans-serif' }}>
      
      {/* Floating Action Bar - Hidden in Print */}
      <div className="no-print" style={{
        display: 'flex', justifyContent: 'space-between', background: '#111', padding: '12px 20px',
        borderRadius: '10px', marginBottom: '20px', border: '1px solid #d4af37', alignItems: 'center',
        position: 'fixed', top: '10px', left: '10px', right: '10px', zIndex: 9999, boxShadow: '0 5px 15px rgba(0,0,0,0.3)'
      }}>
        <span style={{ color: '#d4af37', fontWeight: 'bold', fontSize: '14px' }}>
          📄 طباعة العقود بالكامل ({subscribers.length} عقد) - تم إزالة الهوامش والفريمات تلقائياً
        </span>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button onClick={() => window.print()} style={{
            background: '#d4af37', color: '#000', border: 'none', padding: '8px 16px',
            borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer'
          }}>
            <i className="fas fa-print" /> طباعة الكل
          </button>
          <button onClick={() => router.back()} style={{
            background: '#222', color: '#ccc', border: '1px solid #333', padding: '8px 16px',
            borderRadius: '6px', cursor: 'pointer'
          }}>
            إغلاق
          </button>
        </div>
      </div>

      {/* Main Print Container */}
      <div style={{ paddingTop: '60px' }} className="print-container-wrapper">
        {subscribers.map((sub) => {
          const currentDate = new Date().toLocaleDateString('ar-SY', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
          });

          const activationDate = sub.created_at 
            ? new Date(sub.created_at).toLocaleDateString('ar-SY', { year: 'numeric', month: '2-digit', day: '2-digit' })
            : currentDate;

          return (
            <div key={sub.id} className="subscriber-contract-group">
              
              {/* PAGE 1: Contract Sheet */}
              <div className="page-container">
                {/* LOGO Header Section */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', borderBottom: '1px solid #000', paddingBottom: '10px' }}>
                  {/* Right: RUNNET Logo */}
                  <div style={{ display: 'flex', alignItems: 'center' }}>
                    <img src="/runnet_white.png" alt="RUNNET" style={{ height: '50px', objectFit: 'contain' }} />
                  </div>
                  
                  {/* Left: GHAZLAN NET Logo and Name */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', direction: 'ltr' }}>
                    <span style={{ fontSize: '16px', fontWeight: 'bold', color: '#000', fontFamily: 'Cairo, sans-serif' }}>غزلان نت</span>
                    <img src="/icon-192.png" alt="Ghazlan Net" style={{ height: '40px', width: '40px', objectFit: 'contain' }} />
                  </div>
                </div>

                {/* Introductory text */}
                <p style={{ fontSize: '13px', lineHeight: '1.8', marginBottom: '15px', textAlign: 'justify', fontWeight: '500', color: '#000' }}>
                  هذه العلاقة متفقة مع المقتضيات القانونية و النظم الداخلية أو الدولية المعمول بها ، لذلك فقد اتفق الطرفان و هما بكامل أهليتهما المعتبرة قانوناً للتعاقد على ما يلي :
                </p>

                {/* Dynamic Subscriber Info Card */}
                <div style={{ border: '1px solid #000', borderRadius: '8px', padding: '12px', marginBottom: '15px', background: '#fafafa' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '8px 20px', fontSize: '12px', lineHeight: '1.6' }}>
                    <div><strong>الاسم الكامل للمشترك:</strong> {sub.fullname}</div>
                    <div><strong>اسم المستخدم (يوزر الاشتراك):</strong> <span style={{ fontFamily: 'monospace', fontWeight: 'bold', fontSize: '12.5px' }}>{sub.username}</span></div>
                    <div><strong>رقم الهاتف / الجوال:</strong> {sub.phone || '—'}</div>
                    <div><strong>الرقم الوطني للهوية:</strong> {sub.national_id || '—'}</div>
                    <div><strong>نوع الاتصال بالشبكة:</strong> {sub.connection_type === 'pppoe' ? 'خط منزلي PPPoE' : 'شبكة لاسلكية Hotspot'}</div>
                    <div><strong>باقة الاشتراك الحالية:</strong> {sub.plan_name}</div>
                  </div>
                </div>

                {/* Section 1: Terms and Conditions */}
                <h3 style={{ fontSize: '13px', fontWeight: 'bold', marginBottom: '8px', color: '#000' }}>
                  أولا : شروط وأحكام الخدمة:
                </h3>
                
                <ol style={{ fontSize: '12px', lineHeight: '1.8', paddingRight: '20px', margin: '0 0 20px 0', textAlign: 'justify', listStyleType: 'decimal', color: '#000' }}>
                  <li style={{ marginBottom: '2px' }}>يلتزم المشترك باستخدام الخدمة وفقاً للأنظمة والقوانين.</li>
                  <li style={{ marginBottom: '2px' }}>أي أعطال أو مشكلات تقنية سيتم التعامل معها وفقاً لسياسة الصيانة الخاصة بالشركة.</li>
                  <li style={{ marginBottom: '2px' }}>يحق للشركة تعديل الأسعار أو الباقات مع إشعار المشترك مسبقاً من خلال الموقع الرسمي أو صفحاتنا الرسمية على مواقع التواصل الاجتماعي .</li>
                  <li style={{ marginBottom: '2px' }}>تقديم خدمات مأجورة لتركيب التجهيزات للمشترك في المكان المختار من قبله.</li>
                  <li style={{ marginBottom: '2px' }}>في حال تراجع المشترك عن طلب الاشتراك لأي سبب كان تخصم رسوم المتابعة وأجور التركيب حسب التعرفة النظامية للمزود.</li>
                  <li style={{ marginBottom: '2px' }}>الالتزام بعدم فعل أي عمل يصنف ضمن الجرائم السيبرانية والمعلوماتية.</li>
                  <li style={{ marginBottom: '2px' }}>مزود خدمة الانترنت رن نت غير مسؤول عن أية أضرار يتكبدها المشترك نتيجة سوء استخدامه أو بسبب قوى قاهرة خارجة عن إرادة المزود.</li>
                </ol>

                {/* Signatures */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '20px', marginBottom: '20px', fontSize: '12.5px' }}>
                  <div>
                    <strong>توقيع المشترك :</strong> <span style={{ color: '#aaa' }}>______________________</span>
                  </div>
                  <div>
                    <strong>التاريخ :</strong> &nbsp;&nbsp;&nbsp;&nbsp; / &nbsp;&nbsp;&nbsp;&nbsp; / &nbsp;&nbsp;&nbsp;&nbsp;
                  </div>
                </div>

                {/* Additional Notes */}
                <div style={{ marginTop: '15px', marginBottom: '25px' }}>
                  <strong style={{ fontSize: '12px', display: 'block', marginBottom: '4px' }}>ملاحظات إضافية:</strong>
                  <div style={{ borderBottom: '1px solid #000', height: '22px', fontSize: '12px', paddingRight: '10px' }}>{sub.notes || ''}</div>
                  <div style={{ borderBottom: '1px solid #000', height: '22px' }}></div>
                </div>

                {/* Separator / Cut Line */}
                <div style={{ borderTop: '2px dashed #000', margin: '25px 0', position: 'relative', textAlign: 'center' }}>
                  <span style={{ position: 'absolute', top: '-11px', left: '30px', background: '#fff', padding: '0 10px', fontSize: '10px', color: '#666' }}>
                    ✂️ قص هنا (Cut Line)
                  </span>
                </div>

                {/* Footer Receipt Block */}
                <div style={{ fontSize: '12.5px', lineHeight: '2', color: '#000' }}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px', marginBottom: '12px' }}>
                    <span>تم استلام مبلغ :</span>
                    <strong style={{ borderBottom: '1px solid #000', padding: '0 10px', minWidth: '150px', display: 'inline-block', textAlign: 'center' }}>
                      {sub.price ? `${sub.price.toLocaleString('ar-SY')} ل.س` : '.........................................'}
                    </strong>
                    <span>لقاء الاشتراك بالخدمة لتتضمن كلف التجهيزات ضمن البناء والكابلات للمنزل .</span>
                  </div>
                  
                  <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr 1.2fr', gap: '15px', marginTop: '10px' }}>
                    <div>
                      <strong>رقم الاشتراك :</strong>&nbsp;
                      <span style={{ borderBottom: '1px solid #000', padding: '0 5px', minWidth: '100px', display: 'inline-block', textAlign: 'center', fontFamily: 'monospace', fontWeight: 'bold' }}>
                        {sub.username}
                      </span>
                    </div>
                    <div>
                      <strong>تاريخ التفعيل :</strong>&nbsp;
                      <span style={{ borderBottom: '1px solid #000', padding: '0 5px', minWidth: '90px', display: 'inline-block', textAlign: 'center' }}>
                        {activationDate}
                      </span>
                    </div>
                    <div>
                      <strong>اسم الوكيل المعتمد :</strong>&nbsp;
                      <span style={{ borderBottom: '1px solid #000', padding: '0 5px', minWidth: '100px', display: 'inline-block', textAlign: 'center', fontWeight: 'bold' }}>
                        {sub.agent_name || sub.server_name || 'امجد العابدي'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* PAGE 2: Attachments (only if National IDs are present) */}
              {(sub.national_id_front || sub.national_id_back) && (
                <div className="id-page-container">
                  <h3 style={{ fontSize: '14px', borderRight: '4px solid #000', paddingRight: '8px', marginBottom: '25px', fontWeight: 'bold', color: '#000' }}>
                    مرفقات عقد المشترك ({sub.fullname}) - صورة الهوية الوطنية للوجهين
                  </h3>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '30px', justifyContent: 'center', marginTop: '40px' }}>
                    {sub.national_id_front ? (
                      <div style={{ textAlign: 'center', border: '1px solid #000', padding: '15px', borderRadius: '10px', background: '#fafafa' }}>
                        <span style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '10px' }}>الوجه الأول (Front Side)</span>
                        <img src={sub.national_id_front} alt="ID Front" style={{ width: '100%', maxHeight: '240px', objectFit: 'contain', borderRadius: '6px' }} />
                      </div>
                    ) : (
                      <div style={{ height: '240px', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px dashed #ccc', color: '#888', fontSize: '12px' }}>
                        صورة الوجه الأول غير مرفقة
                      </div>
                    )}
                    
                    {sub.national_id_back ? (
                      <div style={{ textAlign: 'center', border: '1px solid #000', padding: '15px', borderRadius: '10px', background: '#fafafa' }}>
                        <span style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '10px' }}>الوجه الثاني (Back Side)</span>
                        <img src={sub.national_id_back} alt="ID Back" style={{ width: '100%', maxHeight: '240px', objectFit: 'contain', borderRadius: '6px' }} />
                      </div>
                    ) : (
                      <div style={{ height: '240px', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px dashed #ccc', color: '#888', fontSize: '12px' }}>
                        صورة الوجه الثاني غير مرفقة
                      </div>
                    )}
                  </div>
                  <div style={{ marginTop: '100px', borderTop: '1px solid #ddd', paddingTop: '10px', fontSize: '11px', color: '#888', textAlign: 'center' }}>
                    تعتبر هذه المستندات سرية وخاصة بأرشفة اشتراك المشترك لدى شبكة غزلان نت
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Global CSS for Screen Preview and Clean Printing */}
      <style jsx global>{`
        @media print {
          @page {
            size: A4 portrait;
            margin: 0mm !important;
          }
          html, body {
            margin: 0 !important;
            padding: 0 !important;
            background: #fff !important;
            color: #000 !important;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
          .no-print {
            display: none !important;
          }
          .print-container-wrapper {
            padding-top: 0 !important;
          }
          .page-container {
            width: 210mm;
            height: 297mm;
            padding: 15mm 20mm;
            box-sizing: border-box;
            page-break-after: always;
            page-break-inside: avoid;
            background: #fff !important;
            position: relative;
            margin: 0 auto;
          }
          .id-page-container {
            width: 210mm;
            height: 297mm;
            padding: 15mm 20mm;
            box-sizing: border-box;
            page-break-after: always;
            page-break-inside: avoid;
            background: #fff !important;
            position: relative;
            margin: 0 auto;
          }
        }
        
        @media screen {
          body {
            background: #222 !important;
            color: #333 !important;
            padding: 20px;
          }
          .print-container-wrapper {
            padding-top: 80px !important;
          }
          .page-container, .id-page-container {
            background: #fff;
            box-shadow: 0 10px 25px rgba(0,0,0,0.5);
            margin: 30px auto;
            width: 210mm;
            height: 297mm;
            padding: 20mm 25mm;
            box-sizing: border-box;
            border-radius: 8px;
            position: relative;
          }
        }
      `}</style>
    </div>
  );
}

export default function PrintSubscribersPage() {
  return (
    <Suspense fallback={<div style={{ padding: 40, textAlign: 'center', direction: 'rtl', fontFamily: 'Cairo, Tahoma, sans-serif' }}>جاري تحميل الصفحة...</div>}>
      <PrintSubscribersContent />
    </Suspense>
  );
}
