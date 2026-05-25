'use client';

import { useEffect, useState } from 'react';

interface OfflinePayment {
  id: number;
  subscriber_id: number;
  subscriber_name: string;
  subscriber_username: string;
  amount: number;
  receipt_image: string | null;
  status: 'pending' | 'approved' | 'rejected';
  notes: string;
  created_at: string;
}

export default function OfflinePaymentsManager() {
  const [payments, setPayments] = useState<OfflinePayment[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  const fetchPayments = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/subscriber/offline-payment');
      if (res.ok) {
        const data = await res.json();
        setPayments(data.payments || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPayments();
  }, []);

  const handleAction = async (id: number, status: 'approved' | 'rejected') => {
    const confirmMsg = status === 'approved' 
      ? 'هل أنت متأكد من قبول إشعار الدفع هذا وشحن رصيد محفظة المشترك تلقائياً؟'
      : 'هل أنت متأكد من رفض إشعار الدفع هذا؟';
    if (!confirm(confirmMsg)) return;

    try {
      const res = await fetch('/api/subscriber/offline-payment', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status })
      });
      const data = await res.json();
      if (res.ok) {
        setMessage(status === 'approved' ? '✅ تم قبول الإشعار وشحن محفظة المشترك بنجاح!' : '❌ تم رفض إشعار الدفع.');
        setTimeout(() => setMessage(''), 3000);
        fetchPayments();
      } else {
        alert(`خطأ: ${data.error}`);
      }
    } catch {
      alert('حدث خطأ في الاتصال بالخادم');
    }
  };

  return (
    <div style={{ fontFamily: 'Cairo, sans-serif' }}>
      <h2 style={{ color: '#d4af37', marginBottom: 20 }}>مراجعة طلبات الشحن الورقية (إيصالات الدفع)</h2>

      {message && (
        <div style={{
          background: message.includes('✅') ? 'rgba(34,197,94,0.1)' : 'rgba(239,68,68,0.1)',
          color: message.includes('✅') ? '#22c55e' : '#ef4444',
          padding: 12, borderRadius: 12, marginBottom: 15, fontSize: 14, fontWeight: 700, textAlign: 'center'
        }}>{message}</div>
      )}

      <div style={{ background: '#111', border: '1px solid #222', borderRadius: 20, padding: 20 }}>
        {loading ? (
          <p style={{ color: '#666', textAlign: 'center', padding: 20 }}>جاري التحميل...</p>
        ) : payments.length === 0 ? (
          <p style={{ color: '#666', textAlign: 'center', padding: 40 }}>لا توجد طلبات شحن ورقية مضافة في النظام.</p>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', color: '#fff', fontSize: 14, direction: 'rtl', textAlign: 'right' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid #222', color: '#888' }}>
                  <th style={{ padding: '12px 8px' }}>التاريخ</th>
                  <th style={{ padding: '12px 8px' }}>المشترك</th>
                  <th style={{ padding: '12px 8px' }}>المبلغ</th>
                  <th style={{ padding: '12px 8px' }}>رقم الإيصال / التفاصيل</th>
                  <th style={{ padding: '12px 8px' }}>ملاحظات المشترك</th>
                  <th style={{ padding: '12px 8px' }}>الحالة</th>
                  <th style={{ padding: '12px 8px' }}>إجراءات</th>
                </tr>
              </thead>
              <tbody>
                {payments.map(p => (
                  <tr key={p.id} style={{ borderBottom: '1px solid #1a1a1a' }}>
                    <td style={{ padding: '12px 8px', color: '#888', fontSize: 12 }}>
                      {new Date(p.created_at).toLocaleDateString('ar-SA')} {new Date(p.created_at).toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' })}
                    </td>
                    <td style={{ padding: '12px 8px' }}>
                      <div style={{ fontWeight: 600 }}>{p.subscriber_name}</div>
                      <div style={{ color: '#aaa', fontSize: 11 }}>@{p.subscriber_username}</div>
                    </td>
                    <td style={{ padding: '12px 8px', color: '#d4af37', fontWeight: 700 }}>
                      {Number(p.amount).toLocaleString('ar-SA')} ل.س
                    </td>
                    <td style={{ padding: '12px 8px', color: '#ccc' }}>
                      {p.receipt_image || '—'}
                    </td>
                    <td style={{ padding: '12px 8px', color: '#888', fontSize: 12 }}>
                      {p.notes || '—'}
                    </td>
                    <td style={{ padding: '12px 8px' }}>
                      <span style={{
                        padding: '4px 10px', borderRadius: 12, fontSize: 12, fontWeight: 700,
                        background: p.status === 'approved' ? 'rgba(34,197,94,0.1)' : p.status === 'rejected' ? 'rgba(239,68,68,0.1)' : 'rgba(245,158,11,0.1)',
                        color: p.status === 'approved' ? '#22c55e' : p.status === 'rejected' ? '#ef4444' : '#f59e0b'
                      }}>
                        {p.status === 'approved' ? 'مقبول' : p.status === 'rejected' ? 'مرفوض' : 'قيد المراجعة'}
                      </span>
                    </td>
                    <td style={{ padding: '12px 8px' }}>
                      {p.status === 'pending' ? (
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button
                            onClick={() => handleAction(p.id, 'approved')}
                            style={{
                              background: '#22c55e', color: '#fff', border: 'none', padding: '6px 12px',
                              borderRadius: 8, cursor: 'pointer', fontWeight: 700, fontSize: 12
                            }}
                          >
                            قبول وشحن رصيد
                          </button>
                          <button
                            onClick={() => handleAction(p.id, 'rejected')}
                            style={{
                              background: '#ef4444', color: '#fff', border: 'none', padding: '6px 12px',
                              borderRadius: 8, cursor: 'pointer', fontWeight: 700, fontSize: 12
                            }}
                          >
                            رفض الإشعار
                          </button>
                        </div>
                      ) : (
                        <span style={{ color: '#666', fontSize: 12 }}>—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
