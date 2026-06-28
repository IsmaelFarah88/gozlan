'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';

interface Subscriber {
  id: number;
  username: string;
  password: string;
  fullname: string;
  phone: string;
  national_id: string;
  birth_date: string;
  expiry_date: string;
  plan_name: string;
  price: number;
  status: string;
  connection_type: string;
  national_id_front?: string;
  national_id_back?: string;
  created_at?: string;
  server_name?: string;
  notes?: string;
  agent_name?: string;
}

export default function SubscriberContract() {
  const params = useParams();
  const router = useRouter();
  const [sub, setSub] = useState<Subscriber | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const id = params.id;
    if (!id) return;

    fetch(`/api/subscribers?id=${id}`)
      .then((r) => r.json())
      .then((data) => {
        const subs = data.subscribers || [];
        if (subs.length > 0) {
          setSub(subs[0]);
        }
        setLoading(false);
      })
      .catch((err) => {
        console.error(err);
        setLoading(false);
      });
  }, [params.id]);

  useEffect(() => {
    if (sub) {
      // Small timeout to allow images and styles to load fully before printing
      const timer = setTimeout(() => {
        window.print();
      }, 1200);
      return () => clearTimeout(timer);
    }
  }, [sub]);

  if (loading) {
    return (
      <div style={{ padding: 40, textAlign: 'center', fontFamily: 'Cairo, Arial, sans-serif', color: '#888', direction: 'rtl' }}>
        جاري تحميل بيانات العقد...
      </div>
    );
  }

  if (!sub) {
    return (
      <div style={{ padding: 40, textAlign: 'center', fontFamily: 'Cairo, Arial, sans-serif', color: '#ef4444', direction: 'rtl' }}>
        تعذر العثور على بيانات المشترك.
      </div>
    );
  }

  const currentDate = new Date().toLocaleDateString('ar-SY', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });

  const activationDate = sub.created_at 
    ? new Date(sub.created_at).toLocaleDateString('ar-SY', { year: 'numeric', month: '2-digit', day: '2-digit' })
    : currentDate;

  return (
    <div style={{ direction: 'rtl', fontFamily: 'Cairo, Tahoma, Arial, sans-serif' }}>
      
      {/* Floating Action Bar - Hidden in Print */}
      <div className="no-print" style={{
        display: 'flex', justifyContent: 'space-between', background: '#111', padding: '12px 20px',
        borderRadius: '10px', marginBottom: '20px', border: '1px solid #d4af37', alignItems: 'center'
      }}>
        <span style={{ color: '#d4af37', fontWeight: 'bold', fontSize: '14px' }}>📄 معاينة العقد وطباعته (مطابق للنموذج الرسمي)</span>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button onClick={() => window.print()} style={{
            background: '#d4af37', color: '#000', border: 'none', padding: '8px 16px',
            borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer'
          }}>
            <i className="fas fa-print" /> طباعة العقد
          </button>
          <button onClick={() => router.back()} style={{
            background: '#222', color: '#ccc', border: '1px solid #333', padding: '8px 16px',
            borderRadius: '6px', cursor: 'pointer'
          }}>
            رجوع
          </button>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column' }} className="print-container-wrapper">
        
        {/* PAGE 1: Contract Layout Container */}
        <div className="contract-print-page">
          
          {/* LOGO Header Section */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '25px', borderBottom: '1px solid #000', paddingBottom: '15px' }}>
            {/* Right: RUNNET Logo */}
            <div style={{ display: 'flex', alignItems: 'center' }}>
              <img src="/runnet_white.png" alt="RUNNET" style={{ height: '55px', objectFit: 'contain' }} />
            </div>
            
            {/* Left: GHAZLAN NET Logo and Name */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', direction: 'ltr' }}>
              <span style={{ fontSize: '18px', fontWeight: 'bold', color: '#000', fontFamily: 'Cairo, sans-serif' }}>غزلان نت</span>
              <img src="/icon-192.png" alt="Ghazlan Net" style={{ height: '45px', width: '45px', objectFit: 'contain' }} />
            </div>
          </div>

          {/* Introductory text */}
          <p style={{ fontSize: '13.5px', lineHeight: '2', marginBottom: '20px', textAlign: 'justify', fontWeight: '500', color: '#000' }}>
            هذه العلاقة متفقة مع المقتضيات القانونية و النظم الداخلية أو الدولية المعمول بها ، لذلك فقد اتفق الطرفان و هما بكامل أهليتهما المعتبرة قانوناً للتعاقد على ما يلي :
          </p>

          {/* Dynamic Subscriber Info Card */}
          <div style={{ border: '1px solid #ccc', borderRadius: '10px', padding: '15px', marginBottom: '20px', background: '#fafafa' }}>
            <h4 style={{ margin: '0 0 10px 0', fontSize: '13px', color: '#d4af37', fontWeight: 'bold' }}>📋 بيانات المشترك الأساسية (المعرفة تلقائياً):</h4>
            <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '12px 20px', fontSize: '12.5px', lineHeight: '1.8' }}>
              <div><strong>الاسم الكامل للمشترك:</strong> {sub.fullname}</div>
              <div><strong>اسم المستخدم (يوزر الاشتراك):</strong> <span style={{ fontFamily: 'monospace', fontWeight: 'bold', fontSize: '13px' }}>{sub.username}</span></div>
              <div><strong>رقم الهاتف / الجوال:</strong> {sub.phone || '—'}</div>
              <div><strong>الرقم الوطني للهوية:</strong> {sub.national_id || '—'}</div>
              <div><strong>نوع الاتصال بالشبكة:</strong> {sub.connection_type === 'pppoe' ? 'خط منزلي PPPoE' : 'شبكة لاسلكية Hotspot'}</div>
              <div><strong>باقة الاشتراك الحالية:</strong> {sub.plan_name}</div>
            </div>
          </div>

          {/* Section 1: Terms and Conditions */}
          <h3 style={{ fontSize: '14px', fontWeight: 'bold', marginBottom: '10px', color: '#000' }}>
            أولا : شروط وأحكام الخدمة:
          </h3>
          
          <ol style={{ fontSize: '12.5px', lineHeight: '2', paddingRight: '22px', margin: '0 0 25px 0', textAlign: 'justify', listStyleType: 'decimal', color: '#000' }}>
            <li style={{ marginBottom: '4px' }}>يلتزم المشترك باستخدام الخدمة وفقاً للأنظمة والقوانين.</li>
            <li style={{ marginBottom: '4px' }}>أي أعطال أو مشكلات تقنية سيتم التعامل معها وفقاً لسياسة الصيانة الخاصة بالشركة.</li>
            <li style={{ marginBottom: '4px' }}>يحق للشركة تعديل الأسعار أو الباقات مع إشعار المشترك مسبقاً من خلال الموقع الرسمي أو صفحاتنا الرسمية على مواقع التواصل الاجتماعي .</li>
            <li style={{ marginBottom: '4px' }}>تقديم خدمات مأجورة لتركيب التجهيزات للمشترك في المكان المختار من قبله.</li>
            <li style={{ marginBottom: '4px' }}>في حال تراجع المشترك عن طلب الاشتراك لأي سبب كان تخصم رسوم المتابعة وأجور التركيب حسب التعرفة النظامية للمزود.</li>
            <li style={{ marginBottom: '4px' }}>الالتزام بعدم فعل أي عمل يصنف ضمن الجرائم السيبرانية والمعلوماتية.</li>
            <li style={{ marginBottom: '4px' }}>مزود خدمة الانترنت رن نت غير مسؤول عن أية أضرار يتكبدها المشترك نتيجة سوء استخدامه أو بسبب قوى قاهرة خارجة عن إرادة المزود.</li>
          </ol>

          {/* Signatures */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '25px', marginBottom: '25px', fontSize: '13px' }}>
            <div>
              <strong>توقيع المشترك :</strong> <span style={{ color: '#aaa' }}>______________________</span>
            </div>
            <div>
              <strong>التاريخ :</strong> &nbsp;&nbsp;&nbsp;&nbsp; / &nbsp;&nbsp;&nbsp;&nbsp; / &nbsp;&nbsp;&nbsp;&nbsp;
            </div>
          </div>

          {/* Additional Notes */}
          <div style={{ marginTop: '20px', marginBottom: '30px' }}>
            <strong style={{ fontSize: '13px', display: 'block', marginBottom: '6px' }}>ملاحظات إضافية:</strong>
            <div style={{ borderBottom: '1px solid #000', height: '24px', fontSize: '13px', paddingRight: '10px' }}>{sub.notes || ''}</div>
            <div style={{ borderBottom: '1px solid #000', height: '24px' }}></div>
          </div>

          {/* Separator / Cut Line */}
          <div style={{ borderTop: '2px dashed #000', margin: '30px 0', position: 'relative', textAlign: 'center' }}>
            <span style={{ position: 'absolute', top: '-11px', left: '30px', background: '#fff', padding: '0 10px', fontSize: '11px', color: '#666' }}>
              ✂️ قص هنا (Cut Line)
            </span>
          </div>

          {/* Footer Receipt Block */}
          <div style={{ fontSize: '13px', lineHeight: '2.2', color: '#000' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px', marginBottom: '15px' }}>
              <span>تم استلام مبلغ :</span>
              <strong style={{ borderBottom: '1px solid #000', padding: '0 15px', minWidth: '160px', display: 'inline-block', textAlign: 'center' }}>
                {sub.price ? `${sub.price.toLocaleString('ar-SY')} ل.س` : '.........................................'}
              </strong>
              <span>لقاء الاشتراك بالخدمة لتتضمن كلف التجهيزات ضمن البناء والكابلات للمنزل .</span>
            </div>
            
            <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr 1.2fr', gap: '15px', marginTop: '15px' }}>
              <div>
                <strong>رقم الاشتراك :</strong>&nbsp;
                <span style={{ borderBottom: '1px solid #000', padding: '0 8px', minWidth: '110px', display: 'inline-block', textAlign: 'center', fontFamily: 'monospace', fontWeight: 'bold' }}>
                  {sub.username}
                </span>
              </div>
              <div>
                <strong>تاريخ التفعيل :</strong>&nbsp;
                <span style={{ borderBottom: '1px solid #000', padding: '0 8px', minWidth: '100px', display: 'inline-block', textAlign: 'center' }}>
                  {activationDate}
                </span>
              </div>
              <div>
                <strong>اسم الوكيل المعتمد :</strong>&nbsp;
                <span style={{ borderBottom: '1px solid #000', padding: '0 8px', minWidth: '110px', display: 'inline-block', textAlign: 'center', fontWeight: 'bold' }}>
                  {sub.agent_name || sub.server_name || 'امجد العابدي'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* PAGE 2: Attachments (only if National IDs are present) */}
        {(sub.national_id_front || sub.national_id_back) && (
          <div className="id-print-page">
            <h3 style={{ fontSize: '14px', borderRight: '4px solid #000', paddingRight: '8px', marginBottom: '20px', fontWeight: 'bold', color: '#000' }}>
              مرفقات العقد (صورة الهوية الوطنية للوجهين)
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '30px', justifyContent: 'center', marginTop: '30px' }}>
              {sub.national_id_front ? (
                <div style={{ textAlign: 'center', border: '1px solid #000', padding: '10px', borderRadius: '10px', background: '#fafafa' }}>
                  <span style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '8px' }}>الوجه الأول (Front Side)</span>
                  <img src={sub.national_id_front} alt="ID Front" style={{ width: '100%', maxHeight: '220px', objectFit: 'contain', borderRadius: '6px' }} />
                </div>
              ) : (
                <div style={{ height: '220px', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px dashed #ccc', color: '#888', fontSize: '12px' }}>
                  صورة الوجه الأول غير مرفقة
                </div>
              )}
              
              {sub.national_id_back ? (
                <div style={{ textAlign: 'center', border: '1px solid #000', padding: '10px', borderRadius: '10px', background: '#fafafa' }}>
                  <span style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '8px' }}>الوجه الثاني (Back Side)</span>
                  <img src={sub.national_id_back} alt="ID Back" style={{ width: '100%', maxHeight: '220px', objectFit: 'contain', borderRadius: '6px' }} />
                </div>
              ) : (
                <div style={{ height: '220px', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px dashed #ccc', color: '#888', fontSize: '12px' }}>
                  صورة الوجه الثاني غير مرفقة
                </div>
              )}
            </div>
            <div style={{ marginTop: '50px', borderTop: '1px solid #eee', paddingTop: '10px', fontSize: '11px', color: '#888', textAlign: 'center' }}>
              تعتبر هذه المستندات سرية وخاصة بأرشفة اشتراك المشترك لدى شبكة غزلان نت
            </div>
          </div>
        )}

      </div>

      {/* Global CSS Styles for Print Handoff */}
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
          .print-no-padding {
            padding: 0 !important;
            margin: 0 !important;
            border: none !important;
          }
          .contract-print-page {
            width: 210mm;
            height: auto;
            min-height: 280mm;
            padding: 12mm 15mm;
            box-sizing: border-box;
            page-break-after: always;
            page-break-inside: avoid;
            background: #fff !important;
            border: none !important;
            box-shadow: none !important;
            margin: 0 auto !important;
          }
          .contract-print-page:last-child {
            page-break-after: avoid;
          }
          .id-print-page {
            width: 210mm;
            height: auto;
            min-height: 280mm;
            padding: 12mm 15mm;
            box-sizing: border-box;
            page-break-after: avoid;
            page-break-inside: avoid;
            background: #fff !important;
            border: none !important;
            box-shadow: none !important;
            margin: 0 auto !important;
          }
        }
        
        @media screen {
          .contract-print-page {
            background: #fff;
            color: #000;
            border: 1px solid #ddd;
            border-radius: 8px;
            box-shadow: 0 4px 15px rgba(0,0,0,0.1);
            max-width: 800px;
            margin: 20px auto;
            padding: 30px 40px;
            position: relative;
          }
          .id-print-page {
            background: #fff;
            color: #000;
            border: 1px solid #ddd;
            border-radius: 8px;
            box-shadow: 0 4px 15px rgba(0,0,0,0.1);
            max-width: 800px;
            margin: 30px auto;
            padding: 30px 40px;
            position: relative;
          }
        }
      `}</style>
    </div>
  );
}
