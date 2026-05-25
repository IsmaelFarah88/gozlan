'use client';

import { useEffect, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';

interface PaymentRequest {
  id: number;
  subscriber_name: string;
  amount: number;
  status: string;
  bill_id: number | null;
  created_at: string;
}

function AgentBillingContent() {
  const searchParams = useSearchParams();
  const queryUsername = searchParams ? searchParams.get('username') || searchParams.get('name') || '' : '';

  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [requests, setRequests] = useState<PaymentRequest[]>([]);

  useEffect(() => {
    if (queryUsername) {
      setName(queryUsername);
    }
  }, [queryUsername]);

  const fetchHistory = async () => {
    try {
      const res = await fetch('/api/payment-requests');
      const data = await res.json();
      setRequests(data.requests || []);
    } catch {
      setRequests([]);
    }
  };

  useEffect(() => { fetchHistory(); }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !amount) return;

    setLoading(true);
    setMessage('جاري إرسال الطلب...');

    try {
      const res = await fetch('/api/payment-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subscriber_name: name, amount: parseFloat(amount) }),
      });
      const data = await res.json();

      if (data.success) {
        setMessage('✅ تم إرسال طلب الدفع إلى المدير. انتظر الموافقة.');
        setName('');
        setAmount('');
        fetchHistory();
      } else {
        setMessage(`❌ ${data.error}`);
      }
    } catch {
      setMessage('❌ خطأ في الخادم');
    } finally {
      setLoading(false);
    }
  };

  const statusBadge = (status: string) => {
    const styles: Record<string, { bg: string; color: string; text: string }> = {
      pending: { bg: 'rgba(212,175,55,0.2)', color: '#d4af37', text: 'قيد الانتظار' },
      approved: { bg: 'rgba(34,197,94,0.2)', color: '#22c55e', text: 'مقبول' },
      rejected: { bg: 'rgba(239,68,68,0.2)', color: '#ef4444', text: 'مرفوض' },
    };
    const s = styles[status] || styles.pending;
    return (
      <span style={{ padding: '2px 10px', borderRadius: 10, fontSize: 11, background: s.bg, color: s.color, fontWeight: 700 }}>
        {s.text}
      </span>
    );
  };

  return (
    <div>
      {/* Request Form */}
      <div style={{ maxWidth: 500, margin: '0 auto 25px' }}>
        <div style={{
          background: 'linear-gradient(165deg, #1a1a1a, #0a0a0a)',
          border: '1px solid #d4af37', borderRadius: 20, padding: 30,
        }}>
          <h2 style={{ color: '#d4af37', marginBottom: 20, fontSize: 20, textAlign: 'center' }}>
            <i className="fas fa-hand-holding-usd" /> طلب دفع
          </h2>

          <form onSubmit={handleSubmit}>
            <div style={{ marginBottom: 15 }}>
              <label style={{ color: '#888', fontSize: 13, display: 'block', marginBottom: 5 }}>اسم المشترك</label>
              <input
                className="input-field"
                placeholder="اكتب اسم المشترك..."
                value={name}
                onChange={e => setName(e.target.value)}
                required
                style={{ textAlign: 'right' }}
              />
            </div>

            <div style={{ marginBottom: 20 }}>
              <label style={{ color: '#888', fontSize: 13, display: 'block', marginBottom: 5 }}>المبلغ (ل.س)</label>
              <input
                className="input-field"
                type="number"
                placeholder="0"
                value={amount}
                onChange={e => setAmount(e.target.value)}
                required
                min="1"
              />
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

            <button
              type="submit"
              disabled={loading}
              className="btn-gold"
              style={{
                width: '100%', padding: 14, border: 'none', borderRadius: 12,
                cursor: loading ? 'not-allowed' : 'pointer', fontWeight: 700, fontSize: 16,
                opacity: loading ? 0.6 : 1,
              }}
            >
              {loading ? 'جاري الإرسال...' : <><i className="fas fa-paper-plane" /> إرسال طلب الدفع</>}
            </button>
          </form>
        </div>
      </div>

      {/* Request History */}
      <div style={{
        background: '#111', border: '1px solid #333', borderRadius: 20, padding: 25,
      }}>
        <h3 style={{ color: '#d4af37', marginBottom: 15, fontSize: 18 }}>
          <i className="fas fa-clock-rotate-left" /> سجل الطلبات
        </h3>

        {requests.length === 0 ? (
          <p style={{ color: '#666', textAlign: 'center', padding: 30, fontSize: 14 }}>
            لا توجد طلبات سابقة
          </p>
        ) : (
          <div style={{ display: 'grid', gap: 10 }}>
            {requests.map(req => (
              <div key={req.id} style={{
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                padding: '12px 15px', background: '#0a0a0a', borderRadius: 12, border: '1px solid #222',
              }}>
                <div>
                  <div style={{ color: '#fff', fontWeight: 700, fontSize: 14 }}>{req.subscriber_name}</div>
                  <div style={{ color: '#d4af37', fontWeight: 700, fontSize: 13, marginTop: 2 }}>
                    {Number(req.amount).toLocaleString('ar-SA')} ل.س
                  </div>
                  <div style={{ color: '#666', fontSize: 11, marginTop: 2 }}>
                    {new Date(req.created_at).toLocaleDateString('ar-SA')}
                  </div>
                </div>
                <div style={{ textAlign: 'left' }}>
                  {statusBadge(req.status)}
                  {req.bill_id && req.status === 'approved' && (
                    <div style={{ color: '#22c55e', fontSize: 11, marginTop: 4 }}>
                      فاتورة #{req.bill_id}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function AgentBilling() {
  return (
    <Suspense fallback={
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '50vh', fontFamily: 'Cairo, sans-serif' }}>
        <h3 style={{ color: '#d4af37' }}>جاري تحميل بوابة الدفع...</h3>
      </div>
    }>
      <AgentBillingContent />
    </Suspense>
  );
}
