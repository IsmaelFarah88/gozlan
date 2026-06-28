'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';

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
  remaining_debt: number;
  user_id: number;
  wallet_balance: number;
  is_run_net?: number;
  national_id_front?: string;
  national_id_back?: string;
  total_bytes_in?: number;
  total_bytes_out?: number;
}

interface Bill {
  id: number;
  amount: number;
  amount_paid: number;
  status: string;
  paid_at: string;
  paid_from: string;
  payer_name: string;
  notes: string;
}

const formatBytes = (bytes?: number) => {
  if (bytes === undefined || bytes === null || isNaN(bytes)) return '0 بايت';
  const b = Number(bytes);
  if (b === 0) return '0 جيجابايت';
  const k = 1024;
  const sizes = ['بايت', 'كيلوبايت', 'ميجابايت', 'جيجابايت', 'تيرابايت'];
  const i = Math.floor(Math.log(b) / Math.log(k));
  return parseFloat((b / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

export default function SubscriberDetail() {
  const params = useParams();
  const router = useRouter();
  const [sub, setSub] = useState<Subscriber | null>(null);
  const [bills, setBills] = useState<Bill[]>([]);
  const [showPay, setShowPay] = useState(false);
  const [payAmount, setPayAmount] = useState(0);
  const [payMethod, setPayMethod] = useState('wallet');
  const [msg, setMsg] = useState('');

  // Top Up Modal State
  const [showTopUp, setShowTopUp] = useState(false);
  const [topUpAmount, setTopUpAmount] = useState('');
  const [topUpMethod, setTopUpMethod] = useState('cash');
  const [topUpDesc, setTopUpDesc] = useState('');
  const [topUpMsg, setTopUpMsg] = useState('');

  useEffect(() => {
    const id = params.id;
    if (!id) return;

    fetch(`/api/subscribers?id=${id}`).then(r => r.json()).then(data => {
      const subs = data.subscribers || [];
      if (subs.length > 0) {
        setSub(subs[0]);
        setPayAmount(subs[0].price);
      }
    }).catch(() => {});

    fetch(`/api/bills/subscriber?id=${id}`).then(r => r.json()).then(data => {
      setBills(data.bills || []);
    }).catch(() => {});
  }, [params.id]);

  const handlePay = async () => {
    if (!sub) return;
    setMsg('جاري المعالجة...');

    const res = await fetch('/api/bills/pay', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ subscriber_id: sub.id, amount: payAmount, payment_method: payMethod }),
    });
    const data = await res.json();

    if (data.success) {
      setMsg(`✅ ${data.message}`);
      setShowPay(false);
      // Refresh
      const billRes = await fetch(`/api/bills/subscriber?id=${sub.id}`);
      const billData = await billRes.json();
      setBills(billData.bills || []);
      // Update subscriber
      const subRes = await fetch(`/api/subscribers?id=${sub.id}`);
      const subData = await subRes.json();
      const updated = (subData.subscribers || []).filter((s: any) => String(s.id) === String(sub.id));
      if (updated.length > 0) setSub(updated[0]);
    } else {
      setMsg(`❌ ${data.error}`);
    }
  };

  const handleTopUp = async () => {
    if (!sub || !sub.user_id || !topUpAmount) return;
    setTopUpMsg('جاري شحن المحفظة...');

    const res = await fetch('/api/wallet/transfer', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        user_id: sub.user_id,
        amount: parseFloat(topUpAmount),
        payment_method: topUpMethod,
        description: topUpDesc || 'شحن محفظة المشترك مباشرة من تفاصيل المشترك',
      }),
    });
    const data = await res.json();

    if (data.success) {
      setTopUpMsg(`✅ تم شحن المحفظة بنجاح! الرصيد الجديد: ${data.new_balance.toLocaleString('ar-SA')} ل.س`);
      setTopUpAmount('');
      setTopUpDesc('');
      
      // Update subscriber balance
      const id = params.id;
      const subRes = await fetch(`/api/subscribers?id=${id}`);
      const subData = await subRes.json();
      const updated = (subData.subscribers || []).filter((s: any) => String(s.id) === String(sub.id));
      if (updated.length > 0) {
        setSub(updated[0]);
      }
      
      setTimeout(() => {
        setShowTopUp(false);
        setTopUpMsg('');
      }, 1500);
    } else {
      setTopUpMsg(`❌ ${data.error}`);
    }
  };

  if (!sub) {
    return <div style={{ textAlign: 'center', padding: 60, color: '#666' }}>جاري التحميل...</div>;
  }

  const getDaysRemaining = (expiryDateStr: string) => {
    if (!expiryDateStr) return 0;
    const cleanDate = expiryDateStr.includes('T') ? expiryDateStr.split('T')[0] : expiryDateStr;
    const [ey, em, ed] = cleanDate.split('-').map(Number);
    if (isNaN(ey) || isNaN(em) || isNaN(ed)) return 0;
    
    const expiry = new Date(ey, em - 1, ed, 23, 59, 59, 999);
    const diffTime = expiry.getTime() - Date.now();
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  };

  const daysLeft = getDaysRemaining(sub.expiry_date);
  const emojiDeer = String.fromCodePoint(0x1F98C);
  const emojiUser = String.fromCodePoint(0x1F464);
  const emojiKey = String.fromCodePoint(0x1F511);
  const emojiCalendar = String.fromCodePoint(0x1F4C5);
  const emojiNetwork = String.fromCodePoint(0x1F4F6);
  const emojiMoney = String.fromCodePoint(0x1F4B0);
  const emojiGlobe = String.fromCodePoint(0x1F310);

  const waMsg = encodeURIComponent(
    `${emojiDeer} غزلان نت ${emojiDeer}\nمرحباً ${sub.fullname}\n${emojiUser} يوزر: ${sub.username}\n${emojiKey} باسوورد: ${sub.password}\n${emojiCalendar} انتهاء: ${sub.expiry_date}\n${emojiNetwork} الباقة: ${sub.plan_name}`
  );
  const waAlert = encodeURIComponent(
    `${emojiDeer} تنبيه غزلان نت ${emojiDeer}\nأهلاً ${sub.fullname}\nنذكرك بأن اشتراكك ينتهي في ${sub.expiry_date}.\nيرجى التجديد قبل انتهاء الاشتراك.`
  );
  const waPaymentConfirm = encodeURIComponent(
    `${emojiDeer} شبكة غزلان نت ${emojiDeer}\nمرحباً ${sub.fullname}\nتم استلام دفعتك وتجديد الاشتراك بنجاح!\n${emojiMoney} المبلغ: ${sub.price?.toLocaleString('ar-SA')} ل.س\n${emojiCalendar} تاريخ الانتهاء الجديد: ${sub.expiry_date}\nشكراً لتعاملك معنا وتمنياتنا لك بإنترنت ممتع! ${emojiGlobe}`
  );

  return (
    <div>
      <div style={{ marginBottom: 15 }}>
        <button onClick={() => router.back()} style={{ background: '#222', color: '#aaa', border: 'none', borderRadius: 8, padding: '8px 15px', cursor: 'pointer' }}>
          <i className="fas fa-arrow-right" /> رجوع
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-[20px] mb-[20px]">
        <div style={{ background: 'linear-gradient(165deg, #1a1a1a, #0a0a0a)', borderRadius: 25, border: '1px solid #d4af37', padding: 25 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <h2 style={{ color: '#d4af37', margin: 0 }}>{sub.fullname}</h2>
              {sub.is_run_net === 1 && (
                <span style={{
                  fontSize: 11,
                  fontWeight: 900,
                  background: 'linear-gradient(135deg, #d4af37 0%, #aa7c11 100%)',
                  color: '#000',
                  padding: '3px 10px',
                  borderRadius: 8,
                  boxShadow: '0 2px 5px rgba(212,175,55,0.3)'
                }}>
                  رن نت
                </span>
              )}
            </div>
            <span style={{
              padding: '5px 15px', borderRadius: 12, fontSize: 13,
              background: sub.status === 'active' ? 'rgba(34,197,94,0.2)' : 'rgba(239,68,68,0.2)',
              color: sub.status === 'active' ? '#22c55e' : '#ef4444', fontWeight: 700,
            }}>
              {sub.status === 'active' ? '🟢 نشط' : '🔴 منتهي'}
            </span>
          </div>

          <div style={{ display: 'grid', gap: 12 }}>
            {[
              ['👤', 'اسم المستخدم', sub.username],
              ['🔑', 'كلمة المرور', sub.password],
              ['📱', 'رقم الهاتف', sub.phone || '—'],
              ['🆔', 'الرقم الوطني', sub.national_id || '—'],
              ['📶', 'الباقة', sub.plan_name],
              ['💰', 'السعر', `${sub.price?.toLocaleString('ar-SA')} ل.س`],
              ['📅', 'تاريخ الانتهاء', sub.expiry_date],
              ['⏱', 'المتبقي', daysLeft <= 0 ? `منتهي` : `${daysLeft} يوم`],
              ['💳', 'رصيد المحفظة', `${Number(sub.wallet_balance || 0).toLocaleString('ar-SA')} ل.س`],
              ['💳', 'الديون', `${sub.remaining_debt?.toLocaleString('ar-SA') || 0} ل.س`],
            ].map(([icon, label, value], i) => (
              <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', background: '#111', borderRadius: 10, border: '1px solid #222', fontSize: 14 }}>
                <span style={{ color: '#888' }}>{icon} {label}</span>
                <span style={{ color: '#fff', fontWeight: 700 }}>{value}</span>
              </div>
            ))}
          </div>

          {/* Data Usage Section */}
          {sub.is_run_net !== 1 && (
            <div style={{ marginTop: 20, background: '#111', padding: 15, borderRadius: 15, border: '1px solid #222' }}>
              <h4 style={{ color: '#d4af37', marginTop: 0, marginBottom: 12, fontSize: 13, display: 'flex', alignItems: 'center', gap: 6 }}>
                <i className="fas fa-chart-pie" /> استهلاك البيانات (Data Usage)
              </h4>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10, textAlign: 'center' }}>
                <div style={{ background: '#0a0a0a', padding: 10, borderRadius: 10, border: '1px solid #222' }}>
                  <span style={{ fontSize: 11, color: '#888', display: 'block', marginBottom: 4 }}>إجمالي الاستهلاك</span>
                  <span style={{ color: '#fff', fontSize: 13, fontWeight: 700, whiteSpace: 'nowrap' }}>
                    {formatBytes((sub.total_bytes_in || 0) + (sub.total_bytes_out || 0))}
                  </span>
                </div>
                <div style={{ background: '#0a0a0a', padding: 10, borderRadius: 10, border: '1px solid #222' }}>
                  <span style={{ fontSize: 11, color: '#888', display: 'block', marginBottom: 4 }}>تحميل (Download)</span>
                  <span style={{ color: '#22c55e', fontSize: 13, fontWeight: 700, whiteSpace: 'nowrap' }}>
                    {formatBytes(sub.total_bytes_out || 0)}
                  </span>
                </div>
                <div style={{ background: '#0a0a0a', padding: 10, borderRadius: 10, border: '1px solid #222' }}>
                  <span style={{ fontSize: 11, color: '#888', display: 'block', marginBottom: 4 }}>رفع (Upload)</span>
                  <span style={{ color: '#3b82f6', fontSize: 13, fontWeight: 700, whiteSpace: 'nowrap' }}>
                    {formatBytes(sub.total_bytes_in || 0)}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* National ID Photos Display */}
          {(sub.national_id_front || sub.national_id_back) && (
            <div style={{ marginTop: 20, background: '#111', padding: 15, borderRadius: 15, border: '1px solid #222' }}>
              <h4 style={{ color: '#d4af37', marginTop: 0, marginBottom: 12, fontSize: 13, display: 'flex', alignItems: 'center', gap: 6 }}>
                <i className="fas fa-image" /> صور الهوية الشخصية للمشترك
              </h4>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 15 }}>
                {sub.national_id_front ? (
                  <div>
                    <span style={{ fontSize: 11, color: '#888', display: 'block', marginBottom: 4, textAlign: 'center' }}>الوجه الأول</span>
                    <a href={sub.national_id_front} target="_blank" rel="noopener noreferrer" style={{ display: 'block' }}>
                      <img src={sub.national_id_front} alt="ID Front" style={{ width: '100%', maxHeight: 110, objectFit: 'contain', borderRadius: 8, border: '1px solid #333' }} />
                    </a>
                  </div>
                ) : (
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 110, background: '#0a0a0a', borderRadius: 8, color: '#444', fontSize: 11, border: '1px solid #222' }}>الوجه الأول غير متوفر</div>
                )}
                {sub.national_id_back ? (
                  <div>
                    <span style={{ fontSize: 11, color: '#888', display: 'block', marginBottom: 4, textAlign: 'center' }}>الوجه الثاني</span>
                    <a href={sub.national_id_back} target="_blank" rel="noopener noreferrer" style={{ display: 'block' }}>
                      <img src={sub.national_id_back} alt="ID Back" style={{ width: '100%', maxHeight: 110, objectFit: 'contain', borderRadius: 8, border: '1px solid #333' }} />
                    </a>
                  </div>
                ) : (
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 110, background: '#0a0a0a', borderRadius: 8, color: '#444', fontSize: 11, border: '1px solid #222' }}>الوجه الثاني غير متوفر</div>
                )}
              </div>
            </div>
          )}

          <div style={{ display: 'flex', gap: 10, marginTop: 20, flexWrap: 'wrap' }}>
            <button onClick={() => setShowPay(true)} className="btn-gold" style={{ padding: '10px 20px', border: 'none', borderRadius: 10, cursor: 'pointer', fontWeight: 700 }}>
              <i className="fas fa-hand-holding-usd" /> دفع الفاتورة
            </button>
            <button onClick={() => setShowTopUp(true)} className="btn-gold" style={{ padding: '10px 20px', background: 'linear-gradient(45deg, #10b981, #059669)', border: 'none', color: '#fff', borderRadius: 10, cursor: 'pointer', fontWeight: 700 }}>
              <i className="fas fa-wallet" /> شحن المحفظة
            </button>
            <a href={`https://wa.me/${sub.phone}?text=${waMsg}`} target="_blank" style={{ padding: '10px 20px', background: '#064e3b', color: '#10b981', borderRadius: 10, textDecoration: 'none', fontWeight: 700, fontSize: 14 }}>
              <i className="fab fa-whatsapp" /> إرسال الإعدادات
            </a>
            <a href={`https://wa.me/${sub.phone}?text=${waAlert}`} target="_blank" style={{ padding: '10px 20px', background: '#451a03', color: '#f59e0b', borderRadius: 10, textDecoration: 'none', fontWeight: 700, fontSize: 14 }}>
              <i className="fas fa-bell" /> تذكير
            </a>
            <a href={`https://wa.me/${sub.phone}?text=${waPaymentConfirm}`} target="_blank" style={{ padding: '10px 20px', background: '#14532d', color: '#4ade80', borderRadius: 10, textDecoration: 'none', fontWeight: 700, fontSize: 14 }}>
              <i className="fab fa-whatsapp" /> تأكيد الدفع
            </a>
            <Link href={`/admin/subscribers/${sub.id}/contract`} style={{ padding: '10px 20px', background: '#1e3a8a', color: '#60a5fa', borderRadius: 10, textDecoration: 'none', fontWeight: 700, fontSize: 14, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <i className="fas fa-print" /> طباعة العقد
            </Link>
          </div>
        </div>

        <div style={{ background: '#111', borderRadius: 25, border: '1px solid #333', padding: 25 }}>
          <h3 style={{ color: '#d4af37', marginBottom: 15 }}>📋 فواتير سابقة</h3>
          <div style={{ maxHeight: 400, overflowY: 'auto' }}>
            {bills.length === 0 ? (
              <p style={{ color: '#666', textAlign: 'center', padding: 30 }}>لا توجد فواتير</p>
            ) : (
              <table className="data-table" style={{ fontSize: 13 }}>
                <thead>
                  <tr>
                    <th>#</th>
                    <th>المبلغ</th>
                    <th>الحالة</th>
                    <th>الدفع</th>
                    <th>الدافع</th>
                    <th>التاريخ</th>
                  </tr>
                </thead>
                <tbody>
                  {bills.map((b, i) => (
                    <tr key={b.id}>
                      <td style={{ color: '#666' }}>{i + 1}</td>
                      <td style={{ fontWeight: 700 }}>{Number(b.amount).toLocaleString('ar-SA')}</td>
                      <td>
                        <span style={{
                          padding: '2px 8px', borderRadius: 8, fontSize: 11,
                          background: b.status === 'paid' ? 'rgba(34,197,94,0.2)' : 'rgba(245,158,11,0.2)',
                          color: b.status === 'paid' ? '#22c55e' : '#f59e0b',
                        }}>
                          {b.status === 'paid' ? 'مدفوع' : 'معلق'}
                        </span>
                      </td>
                      <td style={{ color: '#888', fontSize: 11 }}>{b.paid_from === 'wallet' ? 'محفظة' : b.paid_from === 'subscriber_wallet' ? 'محفظة المشترك' : b.paid_from === 'debt' ? 'دين' : 'نقداً'}</td>
                      <td style={{ color: '#888' }}>{b.payer_name || '—'}</td>
                      <td style={{ color: '#666', fontSize: 11 }}>
                        {b.paid_at ? new Date(b.paid_at).toLocaleDateString('ar-SA') : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>

      {/* Payment Modal */}
      {showPay && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.8)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000,
        }}>
          <div style={{ background: '#111', border: '1px solid #d4af37', borderRadius: 20, padding: 30, width: 400 }}>
            <h3 style={{ color: '#d4af37', marginBottom: 20 }}>💳 دفع فاتورة {sub.fullname}</h3>

            <div style={{ marginBottom: 15 }}>
              <label style={{ color: '#888', fontSize: 13, display: 'block', marginBottom: 5 }}>المبلغ</label>
              <input className="input-field" type="number" value={payAmount} onChange={e => setPayAmount(Number(e.target.value))} />
            </div>

            <div style={{ marginBottom: 15 }}>
              <label style={{ color: '#888', fontSize: 13, display: 'block', marginBottom: 5 }}>طريقة الدفع</label>
              <select className="input-field" value={payMethod} onChange={e => setPayMethod(e.target.value)}>
                <option value="wallet">من المحفظة (الرصيد الشخصي)</option>
                <option value="subscriber_wallet">من محفظة المشترك نفسه</option>
                <option value="cash">نقداً</option>
                <option value="debt">دين (شحن على الحساب)</option>
              </select>
            </div>

            {msg && (
              <div style={{ padding: 10, marginBottom: 10, borderRadius: 8, background: msg.includes('✅') ? 'rgba(34,197,94,0.1)' : 'rgba(239,68,68,0.1)', color: msg.includes('✅') ? '#22c55e' : '#ef4444', textAlign: 'center', fontSize: 13 }}>
                {msg}
              </div>
            )}

            <div style={{ display: 'flex', gap: 10 }}>
              <button onClick={handlePay} className="btn-gold" style={{ flex: 1, padding: 12, border: 'none', borderRadius: 10, cursor: 'pointer', fontWeight: 700 }}>
                <i className="fas fa-check" /> تأكيد الدفع
              </button>
              <button onClick={() => { setShowPay(false); setMsg(''); }} style={{ padding: '12px 20px', background: '#222', color: '#aaa', border: 'none', borderRadius: 10, cursor: 'pointer' }}>
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Top Up Modal */}
      {showTopUp && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.8)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000,
        }}>
          <div style={{ background: '#111', border: '1px solid #10b981', borderRadius: 20, padding: 30, width: 400 }}>
            <h3 style={{ color: '#10b981', marginBottom: 20 }}>
              <i className="fas fa-wallet" /> شحن محفظة المشترك {sub.fullname}
            </h3>

            <div style={{ marginBottom: 15 }}>
              <label style={{ color: '#888', fontSize: 13, display: 'block', marginBottom: 5 }}>قيمة الشحن (ل.س)</label>
              <input 
                className="input-field" 
                type="number" 
                placeholder="أدخل المبلغ"
                value={topUpAmount} 
                onChange={e => setTopUpAmount(e.target.value)} 
              />
            </div>

            <div style={{ marginBottom: 15 }}>
              <label style={{ color: '#888', fontSize: 13, display: 'block', marginBottom: 5 }}>طريقة الدفع</label>
              <select className="input-field" value={topUpMethod} onChange={e => setTopUpMethod(e.target.value)}>
                <option value="cash">💵 نقدي (كاش)</option>
                <option value="debt">📝 ذمم (دين مؤجل)</option>
                <option value="bank_transfer">🏦 حوالة بنكية / إلكترونية</option>
              </select>
            </div>

            <div style={{ marginBottom: 15 }}>
              <label style={{ color: '#888', fontSize: 13, display: 'block', marginBottom: 5 }}>ملاحظات (اختياري)</label>
              <input 
                className="input-field" 
                placeholder="مثال: دفعة الرصيد لشهر مايو..."
                value={topUpDesc} 
                onChange={e => setTopUpDesc(e.target.value)} 
              />
            </div>

            {topUpMsg && (
              <div style={{ 
                padding: 10, 
                marginBottom: 10, 
                borderRadius: 8, 
                background: topUpMsg.includes('✅') ? 'rgba(16,185,129,0.1)' : 'rgba(239,68,68,0.1)', 
                color: topUpMsg.includes('✅') ? '#10b981' : '#ef4444', 
                textAlign: 'center', 
                fontSize: 13 
              }}>
                {topUpMsg}
              </div>
            )}

            <div style={{ display: 'flex', gap: 10 }}>
              <button 
                onClick={handleTopUp} 
                className="btn-gold" 
                style={{ 
                  flex: 1, 
                  padding: 12, 
                  background: 'linear-gradient(45deg, #10b981, #059669)', 
                  border: 'none', 
                  color: '#fff', 
                  borderRadius: 10, 
                  cursor: 'pointer', 
                  fontWeight: 700 
                }}
              >
                <i className="fas fa-check" /> تأكيد الشحن
              </button>
              <button 
                onClick={() => { setShowTopUp(false); setTopUpMsg(''); }} 
                style={{ padding: '12px 20px', background: '#222', color: '#aaa', border: 'none', borderRadius: 10, cursor: 'pointer' }}
              >
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
