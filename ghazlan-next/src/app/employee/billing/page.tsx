'use client';

import { useEffect, useState, useRef } from 'react';

interface Subscriber {
  id: number;
  username: string;
  fullname: string;
  phone: string;
  expiry_date: string;
  status: string;
  price: number;
}

export default function EmployeeBilling() {
  const [subscribers, setSubscribers] = useState<Subscriber[]>([]);
  const [search, setSearch] = useState('');
  const [message, setMessage] = useState('');
  const [paying, setPaying] = useState<number | null>(null);
  const searchRef = useRef<ReturnType<typeof setTimeout>>(null);

  const fetchSubscribers = async (q = '') => {
    const url = q ? `/api/subscribers?search=${q}` : '/api/subscribers';
    try {
      const res = await fetch(url);
      const data = await res.json();
      setSubscribers(data.subscribers || []);
    } catch {
      setSubscribers([]);
    }
  };

  useEffect(() => {
    fetchSubscribers();
    return () => {
      if (searchRef.current) clearTimeout(searchRef.current);
    };
  }, []);

  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    const q = e.target.value;
    setSearch(q);
    if (searchRef.current) clearTimeout(searchRef.current);
    searchRef.current = setTimeout(() => fetchSubscribers(q), 300);
  };

  const handlePay = async (subscriber: Subscriber, method: 'wallet' | 'cash' | 'subscriber_wallet') => {
    setPaying(subscriber.id);
    setMessage('جاري الدفع...');

    try {
      const res = await fetch('/api/bills/pay', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subscriber_id: subscriber.id,
          amount: subscriber.price,
          payment_method: method,
          notes: `دفع من الموظف - ${method === 'wallet' ? 'محفظة' : method === 'subscriber_wallet' ? 'محفظة المشترك' : 'نقداً'}`,
        }),
      });
      const data = await res.json();

      if (data.success) {
        setMessage(`✅ ${data.message}`);
        fetchSubscribers(search);
      } else {
        setMessage(`❌ ${data.error}`);
      }
    } catch {
      setMessage('❌ خطأ في الخادم');
    } finally {
      setPaying(null);
    }
  };

  return (
    <div>
      <div style={{ marginBottom: 20 }}>
        <input
          type="text"
          placeholder="🔍 ابحث عن مشترك (اسم - يوزر - هاتف)..."
          value={search}
          onChange={handleSearch}
          style={{
            width: '100%', padding: '14px 20px', background: '#151515',
            border: '2px solid #222', borderRadius: 30, color: '#d4af37',
            fontSize: 16, textAlign: 'center', outline: 'none', boxSizing: 'border-box',
          }}
        />
      </div>

      {message && (
        <div style={{
          padding: 12, marginBottom: 15, borderRadius: 10,
          background: message.includes('✅') ? 'rgba(34,197,94,0.1)' : message.includes('❌') ? 'rgba(239,68,68,0.1)' : 'rgba(212,175,55,0.1)',
          color: message.includes('✅') ? '#22c55e' : message.includes('❌') ? '#ef4444' : '#d4af37',
          textAlign: 'center', fontWeight: 700,
        }}>
          {message}
        </div>
      )}

      <div style={{ display: 'grid', gap: 15 }}>
        {subscribers.map(sub => {
          const daysLeft = Math.floor((new Date(sub.expiry_date).getTime() - Date.now()) / 86400000);
          const statusColor = daysLeft < 0 ? '#ef4444' : daysLeft <= 3 ? '#d4af37' : '#22c55e';
          const isPaying = paying === sub.id;

          return (
            <div key={sub.id} style={{
              background: '#111', border: '1px solid #222', borderRadius: 15,
              padding: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            }}>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 900, color: '#fff', fontSize: 16 }}>{sub.fullname}</div>
                <div style={{ color: '#888', fontSize: 12, marginTop: 4 }}>
                  @{sub.username} | {sub.phone || '—'} | الباقة: {sub.price?.toLocaleString('ar-SA')} ل.س
                </div>
                <div style={{ marginTop: 6 }}>
                  <span style={{
                    padding: '2px 10px', borderRadius: 10, fontSize: 11,
                    background: `${statusColor}20`, color: statusColor,
                  }}>
                    {daysLeft < 0 ? `منتهي من ${Math.abs(daysLeft)} يوم` : `متبقي ${daysLeft} يوم`}
                  </span>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button
                  onClick={() => handlePay(sub, 'wallet')}
                  disabled={isPaying}
                  className="btn-gold"
                  style={{
                    padding: '8px 12px', border: 'none', borderRadius: 10,
                    cursor: isPaying ? 'not-allowed' : 'pointer', fontWeight: 700, fontSize: 12,
                    opacity: isPaying ? 0.6 : 1,
                  }}
                >
                  {isPaying ? 'جاري...' : <><i className="fas fa-wallet" /> محفظة</>}
                </button>
                <button
                  onClick={() => handlePay(sub, 'subscriber_wallet')}
                  disabled={isPaying}
                  style={{
                    padding: '8px 12px', background: '#1a1f2e', color: '#60a5fa',
                    border: '1px solid #60a5fa', borderRadius: 10,
                    cursor: isPaying ? 'not-allowed' : 'pointer', fontWeight: 700, fontSize: 12,
                    opacity: isPaying ? 0.6 : 1,
                  }}
                >
                  {isPaying ? 'جاري...' : <><i className="fas fa-user" /> محفظة المشترك</>}
                </button>
                <button
                  onClick={() => handlePay(sub, 'cash')}
                  disabled={isPaying}
                  style={{
                    padding: '8px 12px', background: '#1a2e1a', color: '#22c55e',
                    border: '1px solid #22c55e', borderRadius: 10,
                    cursor: isPaying ? 'not-allowed' : 'pointer', fontWeight: 700, fontSize: 12,
                    opacity: isPaying ? 0.6 : 1,
                  }}
                >
                  {isPaying ? 'جاري...' : <><i className="fas fa-money-bill" /> نقداً</>}
                </button>
              </div>
            </div>
          );
        })}
        {subscribers.length === 0 && (
          <p style={{ color: '#666', textAlign: 'center', padding: 40, fontSize: 16 }}>
            لا يوجد مشتركين
          </p>
        )}
      </div>
    </div>
  );
}
