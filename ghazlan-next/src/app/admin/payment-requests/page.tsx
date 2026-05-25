'use client';

import { useEffect, useState } from 'react';

interface PaymentRequest {
  id: number;
  subscriber_id: number | null;
  subscriber_name: string;
  amount: number;
  agent_id: number;
  agent_name: string;
  status: string;
  bill_id: number | null;
  created_at: string;
}

export default function AdminPaymentRequests() {
  const [requests, setRequests] = useState<PaymentRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [filter, setFilter] = useState('pending');

  const fetchRequests = async (status = 'pending') => {
    setLoading(true);
    try {
      const res = await fetch(`/api/payment-requests?status=${status}`);
      const data = await res.json();
      setRequests(data.requests || []);
    } catch {
      setRequests([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchRequests(filter); }, [filter]);

  const handleApprove = async (id: number) => {
    if (!confirm('تأكيد الموافقة على طلب الدفع؟')) return;
    setMessage('جاري المعالجة...');
    try {
      const res = await fetch(`/api/payment-requests/${id}/approve`, { method: 'POST' });
      const data = await res.json();
      setMessage(data.success ? `✅ ${data.message}` : `❌ ${data.error}`);
      if (data.success) fetchRequests(filter);
    } catch {
      setMessage('❌ خطأ في الخادم');
    }
  };

  const handleReject = async (id: number) => {
    if (!confirm('تأكيد رفض طلب الدفع؟')) return;
    try {
      const res = await fetch(`/api/payment-requests/${id}/reject`, { method: 'POST' });
      const data = await res.json();
      setMessage(data.success ? `❌ ${data.message}` : `❌ ${data.error}`);
      if (data.success) fetchRequests(filter);
    } catch {
      setMessage('❌ خطأ في الخادم');
    }
  };

  return (
    <div>
      <h1 style={{ fontSize: 22, fontWeight: 900, color: '#d4af37', marginBottom: 20 }}>
        <i className="fas fa-hand-holding-usd" /> طلبات الدفع
      </h1>

      <div style={{ display: 'flex', gap: 10, marginBottom: 20 }}>
        {['pending', 'approved', 'rejected'].map(s => (
          <button
            key={s}
            onClick={() => setFilter(s)}
            style={{
              padding: '8px 20px', borderRadius: 10, border: 'none', cursor: 'pointer', fontWeight: 700, fontSize: 13,
              background: filter === s ? '#d4af37' : '#222',
              color: filter === s ? '#000' : '#888',
            }}
          >
            {s === 'pending' ? 'معلق' : s === 'approved' ? 'مقبول' : 'مرفوض'}
          </button>
        ))}
      </div>

      {message && (
        <div style={{
          padding: 12, marginBottom: 15, borderRadius: 10, textAlign: 'center', fontWeight: 700, fontSize: 14,
          background: message.includes('✅') ? 'rgba(34,197,94,0.1)' : message.includes('❌') ? 'rgba(239,68,68,0.1)' : 'rgba(212,175,55,0.1)',
          color: message.includes('✅') ? '#22c55e' : message.includes('❌') ? '#ef4444' : '#d4af37',
        }}>
          {message}
        </div>
      )}

      {loading ? (
        <div style={{ textAlign: 'center', padding: 40, color: '#666' }}>جاري التحميل...</div>
      ) : requests.length === 0 ? (
        <div style={{ textAlign: 'center', padding: 60, color: '#666', fontSize: 16 }}>
          لا توجد طلبات {filter === 'pending' ? 'معلقة' : filter === 'approved' ? 'مقبولة' : 'مرفوضة'}
        </div>
      ) : (
        <div style={{ display: 'grid', gap: 15 }}>
          {requests.map(req => (
            <div key={req.id} style={{
              background: '#111', border: `1px solid ${
                req.status === 'pending' ? '#d4af37' : req.status === 'approved' ? '#22c55e' : '#ef4444'
              }`, borderRadius: 15, padding: 20,
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontWeight: 900, color: '#fff', fontSize: 16 }}>
                    {req.subscriber_name}
                    {!req.subscriber_id && (
                      <span style={{ color: '#f59e0b', fontSize: 11, marginRight: 8 }}>
                        (غير مرتبط)
                      </span>
                    )}
                  </div>
                  <div style={{ color: '#888', fontSize: 13, marginTop: 4 }}>
                    المبلغ: <span style={{ color: '#d4af37', fontWeight: 700 }}>
                      {Number(req.amount).toLocaleString('ar-SA')} ل.س
                    </span>
                  </div>
                  <div style={{ color: '#666', fontSize: 12, marginTop: 2 }}>
                    بواسطة: {req.agent_name} | {new Date(req.created_at).toLocaleDateString('ar-SA')}
                  </div>
                  {req.bill_id && (
                    <div style={{ color: '#22c55e', fontSize: 12, marginTop: 2 }}>
                      فاتورة #<a href={`/admin/bills`} style={{ color: '#22c55e' }}>{req.bill_id}</a>
                    </div>
                  )}
                </div>
                {req.status === 'pending' && (
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button
                      onClick={() => handleApprove(req.id)}
                      className="btn-gold"
                      style={{ padding: '10px 20px', border: 'none', borderRadius: 10, cursor: 'pointer', fontWeight: 700 }}
                    >
                      <i className="fas fa-check" /> تم الدفع
                    </button>
                    <button
                      onClick={() => handleReject(req.id)}
                      style={{ padding: '10px 20px', background: '#2d0a0a', color: '#ef4444', border: 'none', borderRadius: 10, cursor: 'pointer', fontWeight: 700 }}
                    >
                      <i className="fas fa-times" /> رفض
                    </button>
                  </div>
                )}
                {req.status !== 'pending' && (
                  <span style={{
                    padding: '5px 15px', borderRadius: 10, fontSize: 13, fontWeight: 700,
                    background: req.status === 'approved' ? 'rgba(34,197,94,0.2)' : 'rgba(239,68,68,0.2)',
                    color: req.status === 'approved' ? '#22c55e' : '#ef4444',
                  }}>
                    {req.status === 'approved' ? '✅ مقبول' : '❌ مرفوض'}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
