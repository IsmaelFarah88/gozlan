'use client';

import { useEffect, useState } from 'react';

const getDaysRemaining = (expiryDateStr: string) => {
  if (!expiryDateStr) return 0;
  const cleanDate = expiryDateStr.includes('T') ? expiryDateStr.split('T')[0] : expiryDateStr;
  const [ey, em, ed] = cleanDate.split('-').map(Number);
  if (isNaN(ey) || isNaN(em) || isNaN(ed)) return 0;
  
  const expiry = new Date(ey, em - 1, ed, 23, 59, 59, 999);
  const diffTime = expiry.getTime() - Date.now();
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
};

export default function ExpiringSubscribers() {
  const [subs, setSubs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [days, setDays] = useState(7);
  const [minDays, setMinDays] = useState(7);
  const [sent, setSent] = useState<Set<number>>(new Set());

  const load = async (d: number) => {
    setLoading(true);
    const res = await fetch('/api/subscribers?status=active');
    const data = await res.json();
    const filtered = (data.subscribers || []).filter((s: any) => {
      if (!s.expiry_date) return false;
      const left = getDaysRemaining(s.expiry_date);
      return left >= 0 && left <= d;
    });
    setSubs(filtered);
    setLoading(false);
  };

  useEffect(() => { load(minDays); }, [minDays]);

  const handleSend = (sub: any) => {
    const leftDays = getDaysRemaining(sub.expiry_date);
    const emojiUser = String.fromCodePoint(0x1F464);
    const emojiCalendar = String.fromCodePoint(0x1F4C5);
    const emojiNetwork = String.fromCodePoint(0x1F4F6);
    const emojiHourglass = String.fromCodePoint(0x23F3);

    const msg = encodeURIComponent(
      `تذكير: اشتراكك في غزلان نت يقترب من الانتهاء!\n\n` +
      `${emojiUser} اسم المستخدم: ${sub.username}\n` +
      `${emojiCalendar} تاريخ الانتهاء: ${sub.expiry_date}\n` +
      `${emojiNetwork} الباقة: ${sub.plan_name}\n` +
      `${emojiHourglass} متبقي: ${leftDays <= 0 ? 'منتهي' : `${leftDays} يوم`}\n\n` +
      `يرجى تجديد الاشتراك قبل انتهاء التاريخ.`
    );
    const phone = sub.phone?.replace(/^0/, '963');
    if (phone) {
      window.open(`https://wa.me/${phone}?text=${msg}`, '_blank');
      setSent(prev => new Set(prev).add(sub.id));
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 25 }}>
        <h1 style={{ fontSize: 22, fontWeight: 900, color: '#d4af37', margin: 0 }}>
          <i className="fas fa-clock" /> المشتركين المنتهية قريباً
        </h1>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <label style={{ color: '#888', fontSize: 13 }}>الأيام المتبقية:</label>
          <input type="number" min={1} max={90} value={days}
            onChange={e => setDays(Number(e.target.value))}
            style={{ width: 70, padding: 8, borderRadius: 8, border: '1px solid #333', background: '#0c0c0c', color: '#fff', textAlign: 'center' }}
          />
          <button onClick={() => setMinDays(days)} className="btn-gold" style={{ padding: '8px 15px', border: 'none', borderRadius: 8, cursor: 'pointer', fontWeight: 700 }}>
            <i className="fas fa-search" /> عرض
          </button>
        </div>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', color: '#666', padding: 60 }}>جاري التحميل...</div>
      ) : subs.length === 0 ? (
        <div style={{ background: '#111', borderRadius: 15, border: '1px solid #333', padding: 50, textAlign: 'center', color: '#888' }}>
          <i className="fas fa-check-circle" style={{ fontSize: 40, color: '#22c55e', marginBottom: 10 }} /><br />
          لا يوجد مشتركين تنتهي اشتراكاتهم في خلال {minDays} يوم
        </div>
      ) : (
        <div style={{ display: 'grid', gap: 12 }}>
          {subs.map(sub => {
            const daysLeft = getDaysRemaining(sub.expiry_date);
            const color = daysLeft <= 3 ? '#ef4444' : daysLeft <= 7 ? '#f59e0b' : '#22c55e';
            const isSent = sent.has(sub.id);
            return (
              <div key={sub.id} style={{
                background: '#111', borderRadius: 15, border: '1px solid #333',
                padding: '15px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                borderRight: `4px solid ${color}`,
              }}>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 800, color: '#fff', fontSize: 15 }}>{sub.fullname || sub.username}</div>
                  <div style={{ display: 'flex', gap: 15, marginTop: 5, fontSize: 13 }}>
                    <span style={{ color: '#d4af37' }}>{sub.plan_name}</span>
                    <span style={{ color: '#888' }}>{sub.phone || '—'}</span>
                    <span style={{ color }}>{sub.expiry_date}</span>
                    <span style={{ color, fontWeight: 700 }}>{daysLeft <= 0 ? 'منتهي' : `${daysLeft} يوم`}</span>
                  </div>
                </div>
                <button onClick={() => handleSend(sub)} disabled={!sub.phone || isSent} style={{
                  padding: '8px 16px', border: 'none', borderRadius: 10, cursor: sub.phone && !isSent ? 'pointer' : 'not-allowed',
                  fontWeight: 700, fontSize: 12,
                  background: isSent ? '#22c55e' : sub.phone ? '#25D366' : '#333',
                  color: '#fff',
                }}>
                  <i className="fab fa-whatsapp" /> {isSent ? 'تم الإرسال' : 'تذكير واتساب'}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
