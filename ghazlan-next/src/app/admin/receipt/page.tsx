'use client';

import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';

export default function ReceiptPage() {
  const searchParams = useSearchParams();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const billId = searchParams.get('bill_id');
    const name = searchParams.get('name');
    const amount = searchParams.get('amount');
    const date = searchParams.get('date');

    if (billId) {
      setData({ bill_id: billId, name, amount, date: date || new Date().toLocaleDateString('ar-SA') });
    }
    setLoading(false);
  }, [searchParams]);

  useEffect(() => {
    if (!loading && data) {
      setTimeout(() => window.print(), 500);
    }
  }, [loading, data]);

  if (loading) return <div style={{ background: '#000', height: '100vh', color: '#d4af37', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>جاري التحميل...</div>;
  if (!data) return <div style={{ background: '#000', height: '100vh', color: '#ef4444', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>بيانات غير صحيحة</div>;

  return (
    <div style={{
      background: '#000', minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontFamily: "'Cairo', sans-serif", padding: 20,
    }}>
      <div style={{
        background: '#fff', color: '#000', width: 320, padding: 30, borderRadius: 15,
        border: '5px solid #d4af37', textAlign: 'center',
      }}>
        <h1 style={{ color: '#d4af37', fontSize: 28, margin: '0 0 5px' }}>🦌 غزلان نت</h1>
        <p style={{ color: '#888', fontSize: 12, margin: '0 0 20px' }}>فاتورة دفع</p>

        <div style={{ borderTop: '2px dashed #d4af37', borderBottom: '2px dashed #d4af37', padding: '15px 0', marginBottom: 15 }}>
          <div style={{ marginBottom: 10 }}>
            <div style={{ color: '#888', fontSize: 11 }}>المشترك</div>
            <div style={{ fontWeight: 900, fontSize: 18 }}>{data.name || '—'}</div>
          </div>
          <div style={{ marginBottom: 10 }}>
            <div style={{ color: '#888', fontSize: 11 }}>المبلغ المدفوع</div>
            <div style={{ fontWeight: 900, fontSize: 24, color: '#22c55e' }}>{Number(data.amount).toLocaleString('ar-SA')} ل.س</div>
          </div>
          <div>
            <div style={{ color: '#888', fontSize: 11 }}>التاريخ</div>
            <div style={{ fontWeight: 700 }}>{data.date}</div>
          </div>
        </div>

        <div style={{ fontSize: 11, color: '#888' }}>
          <p>شكراً لثقتكم بخدماتنا</p>
          <p style={{ color: '#d4af37', fontWeight: 700 }}>غزلان نت - اختيارك الأفضل</p>
        </div>
      </div>
    </div>
  );
}
