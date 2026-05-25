'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import StatsCard from '@/components/StatsCard';

interface Transaction {
  id: number;
  type: 'credit' | 'debit';
  amount: string | number;
  balance_before: string | number;
  balance_after: string | number;
  description: string;
  payment_method: string;
  created_at: string;
  user_name: string;
  target_name: string;
}

interface PaymentRequest {
  id: number;
  subscriber_id: number | null;
  subscriber_name: string;
  amount: string | number;
  status: 'pending' | 'approved' | 'rejected';
  created_at: string;
}

export default function AgentDashboard() {
  const [user, setUser] = useState<any>(null);
  const [stats, setStats] = useState({ today_collected: 0, total_bills: 0 });
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [paymentRequests, setPaymentRequests] = useState<PaymentRequest[]>([]);
  const [activeTab, setActiveTab] = useState<'transactions' | 'payment_requests' | 'sub_agents' | 'subscriber_search'>('transactions');
  
  // Subscriber Search state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchedSubs, setSearchedSubs] = useState<any[]>([]);
  const [searching, setSearching] = useState(false);
  
  // Form state for new payment request
  const [showRequestForm, setShowRequestForm] = useState(false);
  const [requestForm, setRequestForm] = useState({ subscriber_name: '', amount: '' });
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');

  // Sub-agents state
  const [subAgents, setSubAgents] = useState<any[]>([]);
  const [showSubAgentForm, setShowSubAgentForm] = useState(false);
  const [subAgentForm, setSubAgentForm] = useState({ username: '', password: '', full_name: '', phone: '' });
  const [transferAgentId, setTransferAgentId] = useState<number | null>(null);
  const [transferAmount, setTransferAmount] = useState('');



  const handleSearchSub = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setSearching(true);
    try {
      const res = await fetch(`/api/subscribers?search=${encodeURIComponent(searchQuery)}`);
      if (res.ok) {
        const data = await res.json();
        setSearchedSubs(data.subscribers || []);
      } else {
        console.error('Failed to search subscribers');
      }
    } catch (err) {
      console.error('Error searching subscribers:', err);
    } finally {
      setSearching(false);
    }
  };

  const fetchData = async () => {
    try {
      // 1. Fetch current agent user details
      const userRes = await fetch('/api/auth/me');
      const userData = await userRes.json();
      if (userData.user) {
        setUser(userData.user);
      }

      // 2. Fetch bills for stats
      const billRes = await fetch('/api/bills');
      const bills = await billRes.json();
      const billList = bills.bills || [];
      const today = new Date().toISOString().split('T')[0];
      const todayPaid = billList.filter((b: any) => b.status === 'paid' && b.paid_at?.startsWith(today));
      setStats({
        today_collected: todayPaid.reduce((s: number, b: any) => s + parseFloat(b.amount_paid), 0),
        total_bills: billList.filter((b: any) => b.status === 'paid').length,
      });

      // 3. Fetch recent wallet transactions
      const txRes = await fetch('/api/wallet/transactions?limit=10');
      const txData = await txRes.json();
      setTransactions(txData.transactions || []);

      // 4. Fetch recent payment requests
      const prRes = await fetch('/api/payment-requests');
      const prData = await prRes.json();
      setPaymentRequests(prData.requests || []);

      // 5. Fetch sub-agents
      const subRes = await fetch('/api/agent/sub-agents');
      if (subRes.ok) {
        const subData = await subRes.json();
        setSubAgents(subData.subAgents || []);
      }
    } catch (err) {
      console.error('Error fetching dashboard data:', err);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCreateRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setMessage('');
    try {
      const res = await fetch('/api/payment-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestForm),
      });
      const data = await res.json();
      if (data.success) {
        setMessage('✅ تم إرسال طلب الدفع للمدير بنجاح!');
        setRequestForm({ subscriber_name: '', amount: '' });
        setTimeout(() => {
          setShowRequestForm(false);
          setMessage('');
        }, 2000);
        fetchData(); // Refresh logs
      } else {
        setMessage(`❌ خطأ: ${data.error}`);
      }
    } catch {
      setMessage('❌ خطأ في الاتصال بالخادم');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateSubAgent = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setMessage('');
    try {
      const res = await fetch('/api/agent/sub-agents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(subAgentForm),
      });
      const data = await res.json();
      if (res.ok) {
        setMessage('✅ تم إنشاء الوكيل الفرعي بنجاح!');
        setSubAgentForm({ username: '', password: '', full_name: '', phone: '' });
        setTimeout(() => {
          setShowSubAgentForm(false);
          setMessage('');
        }, 2000);
        fetchData();
      } else {
        setMessage(`❌ خطأ: ${data.error}`);
      }
    } catch {
      setMessage('❌ خطأ في الاتصال بالخادم');
    } finally {
      setSubmitting(false);
    }
  };

  const handleTransferBalance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!transferAgentId) return;
    setSubmitting(true);
    setMessage('');
    try {
      const res = await fetch('/api/agent/transfer-balance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sub_agent_id: transferAgentId, amount: transferAmount }),
      });
      const data = await res.json();
      if (res.ok) {
        setMessage('✅ تم تحويل الرصيد بنجاح!');
        setTransferAmount('');
        setTimeout(() => {
          setTransferAgentId(null);
          setMessage('');
        }, 2000);
        fetchData();
      } else {
        setMessage(`❌ خطأ: ${data.error}`);
      }
    } catch {
      setMessage('❌ خطأ في الاتصال بالخادم');
    } finally {
      setSubmitting(false);
    }
  };



  return (
    <div style={{ fontFamily: 'Cairo, sans-serif' }}>
      {/* Upper Welcoming Section */}
      {user && (
        <div style={{
          background: 'linear-gradient(135deg, #1e1e1e 0%, #121212 100%)',
          borderRadius: 25, border: '1px solid #333',
          padding: '20px 25px', marginBottom: 25,
          display: 'flex', justifyContent: 'space-between', alignItems: 'center'
        }}>
          <div>
            <h2 style={{ color: '#d4af37', margin: 0, fontSize: 24, fontWeight: 900 }}>أهلاً بك، {user.full_name} 👋</h2>
            <p style={{ color: '#888', margin: '5px 0 0 0', fontSize: 14 }}>لوحة تحكم الوكيل والمبيعات اليومية</p>
          </div>
          <div style={{ textAlign: 'left' }}>
            <span style={{ fontSize: 12, color: '#888' }}>رقم الهاتف:</span>
            <div style={{ color: '#fff', fontWeight: 700, fontSize: 15 }}>{user.phone || 'غير مسجل'}</div>
          </div>
        </div>
      )}

      {/* Grid of StatsCards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 15, marginBottom: 25 }}>
        <StatsCard 
          icon="fa-wallet" 
          label="رصيد المحفظة الحالي" 
          value={`${(user?.wallet_balance || 0).toLocaleString('ar-SA')} ل.س`} 
          color="#22c55e" 
          bgColor="linear-gradient(165deg, rgba(34,197,94,0.1), rgba(0,0,0,0.85))"
        />
        <StatsCard 
          icon="fa-money-bill-wave" 
          label="تم التحصيل اليوم" 
          value={`${stats.today_collected.toLocaleString('ar-SA')} ل.س`} 
          color="#c5a059" 
        />
        <StatsCard 
          icon="fa-check-double" 
          label="إجمالي الفواتير المدفوعة" 
          value={stats.total_bills} 
          color="#d4af37" 
        />
      </div>

      {/* Quick Actions & Send Payment Request */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 20, marginBottom: 25 }}>
        <div style={{ background: '#111', borderRadius: 25, border: '1px solid #222', padding: 25 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
            <h3 style={{ color: '#d4af37', margin: 0, fontSize: 20, fontWeight: 900 }}>
              <i className="fas fa-bolt" style={{ marginLeft: 8 }} /> مركز العمليات السريعة
            </h3>
            <div style={{ display: 'flex', gap: 10 }}>
              <button
                onClick={() => { setShowRequestForm(!showRequestForm); }}
                className="btn-gold"
                style={{
                  padding: '10px 15px', borderRadius: 20, border: 'none',
                  cursor: 'pointer', fontWeight: 700, fontSize: 13
                }}
              >
                <i className="fas fa-plus-circle" style={{ marginLeft: 6 }} /> 
                {showRequestForm ? 'إغلاق النموذج' : 'طلب رصيد من المدير'}
              </button>
            </div>
          </div>

          {showRequestForm && (
            <form onSubmit={handleCreateRequest} style={{
              background: '#0a0a0a', padding: 20, borderRadius: 20,
              border: '1px dashed #d4af37', marginBottom: 20
            }}>
              <h4 style={{ color: '#d4af37', marginTop: 0, marginBottom: 15, fontSize: 16 }}>إرسال طلب شحن / دفع رصيد</h4>
              {message && <div style={{
                background: message.includes('✅') ? 'rgba(34,197,94,0.1)' : 'rgba(239,68,68,0.1)',
                color: message.includes('✅') ? '#22c55e' : '#ef4444',
                padding: 12, borderRadius: 12, marginBottom: 15, fontSize: 14, fontWeight: 700, textAlign: 'center'
              }}>{message}</div>}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 15, marginBottom: 15 }}>
                <div>
                  <label style={{ display: 'block', color: '#888', fontSize: 12, marginBottom: 5 }}>اسم المشترك أو الوصف</label>
                  <input
                    type="text"
                    required
                    className="input-field"
                    placeholder="مثال: شحن رصيد المحفظة / اسم المشترك"
                    value={requestForm.subscriber_name}
                    onChange={e => setRequestForm({ ...requestForm, subscriber_name: e.target.value })}
                    style={{ width: '100%', height: 48, background: '#111', border: '1px solid #222', borderRadius: 12, color: '#fff', textAlign: 'center' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', color: '#888', fontSize: 12, marginBottom: 5 }}>المبلغ المطلـوب (ل.س)</label>
                  <input
                    type="number"
                    required
                    className="input-field"
                    placeholder="المبلغ بالليرة السورية"
                    value={requestForm.amount}
                    onChange={e => setRequestForm({ ...requestForm, amount: e.target.value })}
                    style={{ width: '100%', height: 48, background: '#111', border: '1px solid #222', borderRadius: 12, color: '#fff', textAlign: 'center' }}
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="btn-gold"
                style={{ width: '100%', height: 48, borderRadius: 12, border: 'none', cursor: 'pointer', fontWeight: 900 }}
              >
                {submitting ? 'جاري الإرسال...' : 'إرسال طلب الدفع الفوري ✅'}
              </button>
            </form>
          )}



          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 15 }}>
            <Link href="/agent/billing" style={{
              background: 'linear-gradient(135deg, #c5a059 0%, #8c6d31 100%)', color: '#000',
              padding: 20, borderRadius: 20, textDecoration: 'none', fontWeight: 900,
              fontSize: 16, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
              boxShadow: '0 8px 25px rgba(197,160,89,0.15)', transition: '0.3s'
            }}>
              <i className="fas fa-cash-register" style={{ fontSize: 24, marginBottom: 8 }} />
              تحصيل فواتير المشتركين
            </Link>
            <Link href="/agent/chat" style={{
              background: '#151515', color: '#fff', padding: 20, borderRadius: 20,
              textDecoration: 'none', fontWeight: 800, fontSize: 16, display: 'flex', flexDirection: 'column',
              alignItems: 'center', justifyContent: 'center', border: '1px solid #252525', transition: '0.3s'
            }}>
              <i className="fas fa-comments" style={{ fontSize: 24, marginBottom: 8, color: '#d4af37' }} />
              محادثة الدعم والادارة
            </Link>
          </div>
        </div>
      </div>

      {/* Tabs & Logging Area */}
      <div style={{ background: '#111', borderRadius: 25, border: '1px solid #222', padding: 20, overflow: 'hidden' }}>
        <div style={{ display: 'flex', gap: 10, borderBottom: '2px solid #222', paddingBottom: 15, marginBottom: 20, flexWrap: 'wrap' }}>
          <button
            onClick={() => setActiveTab('transactions')}
            style={{
              background: activeTab === 'transactions' ? 'rgba(212,175,55,0.1)' : 'transparent',
              color: activeTab === 'transactions' ? '#d4af37' : '#888',
              border: activeTab === 'transactions' ? '1px solid #d4af37' : 'none',
              padding: '10px 20px', borderRadius: 15, cursor: 'pointer', fontWeight: 800, fontSize: 14, transition: '0.3s'
            }}
          >
            📊 كشف حساب المعاملات الأخيرة
          </button>
          <button
            onClick={() => setActiveTab('payment_requests')}
            style={{
              background: activeTab === 'payment_requests' ? 'rgba(212,175,55,0.1)' : 'transparent',
              color: activeTab === 'payment_requests' ? '#d4af37' : '#888',
              border: activeTab === 'payment_requests' ? '1px solid #d4af37' : 'none',
              padding: '10px 20px', borderRadius: 15, cursor: 'pointer', fontWeight: 800, fontSize: 14, transition: '0.3s'
            }}
          >
            ⌛ سجل طلبات الدفع والتحقق
          </button>
          <button
            onClick={() => setActiveTab('sub_agents')}
            style={{
              background: activeTab === 'sub_agents' ? 'rgba(212,175,55,0.1)' : 'transparent',
              color: activeTab === 'sub_agents' ? '#d4af37' : '#888',
              border: activeTab === 'sub_agents' ? '1px solid #d4af37' : 'none',
              padding: '10px 20px', borderRadius: 15, cursor: 'pointer', fontWeight: 800, fontSize: 14, transition: '0.3s'
            }}
          >
            👥 الوكلاء الفرعيين التابعين لي
          </button>
          <button
            onClick={() => setActiveTab('subscriber_search')}
            style={{
              background: activeTab === 'subscriber_search' ? 'rgba(212,175,55,0.1)' : 'transparent',
              color: activeTab === 'subscriber_search' ? '#d4af37' : '#888',
              border: activeTab === 'subscriber_search' ? '1px solid #d4af37' : 'none',
              padding: '10px 20px', borderRadius: 15, cursor: 'pointer', fontWeight: 800, fontSize: 14, transition: '0.3s'
            }}
          >
            🔍 الاستعلام عن مشترك
          </button>
        </div>

        {activeTab === 'transactions' ? (
          <div>
            {transactions.length === 0 ? (
              <div style={{ textAlign: 'center', color: '#666', padding: 30 }}>لا توجد معاملات مالية مسجلة حالياً.</div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', color: '#fff', fontSize: 14, direction: 'rtl', textAlign: 'right' }}>
                  <thead>
                    <tr style={{ borderBottom: '2px solid #222', color: '#888' }}>
                      <th style={{ padding: '12px 8px' }}>التاريخ</th>
                      <th style={{ padding: '12px 8px' }}>العملية</th>
                      <th style={{ padding: '12px 8px' }}>المبلغ</th>
                      <th style={{ padding: '12px 8px' }}>الرصيد السابق</th>
                      <th style={{ padding: '12px 8px' }}>الرصيد بعد</th>
                      <th style={{ padding: '12px 8px' }}>التفاصيل</th>
                    </tr>
                  </thead>
                  <tbody>
                    {transactions.map((tx) => {
                      const isCredit = tx.type === 'credit';
                      return (
                        <tr key={tx.id} style={{ borderBottom: '1px solid #1a1a1a' }}>
                          <td style={{ padding: '12px 8px', color: '#888', direction: 'ltr', textAlign: 'right' }}>
                            {new Date(tx.created_at).toLocaleString('ar-SA', { hour12: false })}
                          </td>
                          <td style={{ padding: '12px 8px' }}>
                            <span style={{
                              padding: '2px 8px', borderRadius: 10, fontSize: 11, fontWeight: 700,
                              background: isCredit ? 'rgba(34,197,94,0.1)' : 'rgba(239,68,68,0.1)',
                              color: isCredit ? '#22c55e' : '#ef4444'
                            }}>
                              {isCredit ? 'إيداع / شحن' : 'سحب / دفع'}
                            </span>
                          </td>
                          <td style={{ padding: '12px 8px', fontWeight: 700, color: isCredit ? '#22c55e' : '#ef4444' }}>
                            {isCredit ? '+' : '-'}{Number(tx.amount).toLocaleString('ar-SA')} ل.س
                          </td>
                          <td style={{ padding: '12px 8px', color: '#aaa' }}>{Number(tx.balance_before).toLocaleString('ar-SA')} ل.س</td>
                          <td style={{ padding: '12px 8px', fontWeight: 600 }}>{Number(tx.balance_after).toLocaleString('ar-SA')} ل.س</td>
                          <td style={{ padding: '12px 8px', color: '#ccc' }}>{tx.description}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ) : activeTab === 'payment_requests' ? (
          <div>
            {paymentRequests.length === 0 ? (
              <div style={{ textAlign: 'center', color: '#666', padding: 30 }}>لا توجد طلبات دفع مسجلة حالياً.</div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', color: '#fff', fontSize: 14, direction: 'rtl', textAlign: 'right' }}>
                  <thead>
                    <tr style={{ borderBottom: '2px solid #222', color: '#888' }}>
                      <th style={{ padding: '12px 8px' }}>تاريخ الطلب</th>
                      <th style={{ padding: '12px 8px' }}>اسم المشترك</th>
                      <th style={{ padding: '12px 8px' }}>المبلغ المطلوب</th>
                      <th style={{ padding: '12px 8px' }}>حالة الطلب</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paymentRequests.map((pr) => {
                      let statusBg = 'rgba(212,175,55,0.1)';
                      let statusColor = '#d4af37';
                      let statusText = 'معلق للموافقة';
                      if (pr.status === 'approved') {
                        statusBg = 'rgba(34,197,94,0.1)';
                        statusColor = '#22c55e';
                        statusText = 'مقبول / تم الشحن';
                      } else if (pr.status === 'rejected') {
                        statusBg = 'rgba(239,68,68,0.1)';
                        statusColor = '#ef4444';
                        statusText = 'مرفوض من الإدارة';
                      }

                      return (
                        <tr key={pr.id} style={{ borderBottom: '1px solid #1a1a1a' }}>
                          <td style={{ padding: '12px 8px', color: '#888', direction: 'ltr', textAlign: 'right' }}>
                            {new Date(pr.created_at).toLocaleString('ar-SA', { hour12: false })}
                          </td>
                          <td style={{ padding: '12px 8px', fontWeight: 600 }}>{pr.subscriber_name}</td>
                          <td style={{ padding: '12px 8px', fontWeight: 700, color: '#d4af37' }}>
                            {Number(pr.amount).toLocaleString('ar-SA')} ل.س
                          </td>
                          <td style={{ padding: '12px 8px' }}>
                            <span style={{
                              padding: '4px 10px', borderRadius: 12, fontSize: 12, fontWeight: 700,
                              background: statusBg, color: statusColor
                            }}>
                              {statusText}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ) : activeTab === 'sub_agents' ? (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <h4 style={{ color: '#d4af37', margin: 0 }}>الوكلاء الفرعيين التابعين لحسابك</h4>
              <button onClick={() => setShowSubAgentForm(!showSubAgentForm)} className="btn-gold" style={{ padding: '8px 16px', border: 'none', borderRadius: 10, cursor: 'pointer', fontSize: 12 }}>
                {showSubAgentForm ? 'إغلاق النموذج' : 'إضافة وكيل فرعي جديد'}
              </button>
            </div>

            {showSubAgentForm && (
              <form onSubmit={handleCreateSubAgent} style={{ background: '#0a0a0a', padding: 20, borderRadius: 15, border: '1px dashed #d4af37', marginBottom: 20 }}>
                <h5 style={{ color: '#d4af37', marginTop: 0, marginBottom: 12 }}>إنشاء حساب وكيل فرعي</h5>
                {message && <div style={{ background: 'rgba(212,175,55,0.1)', color: '#d4af37', padding: 10, borderRadius: 8, marginBottom: 10, textAlign: 'center', fontSize: 12 }}>{message}</div>}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 15 }}>
                  <input className="input-field" placeholder="اسم المستخدم" value={subAgentForm.username} onChange={e => setSubAgentForm({ ...subAgentForm, username: e.target.value })} required />
                  <input className="input-field" type="password" placeholder="كلمة المرور" value={subAgentForm.password} onChange={e => setSubAgentForm({ ...subAgentForm, password: e.target.value })} required />
                  <input className="input-field" placeholder="الاسم الكامل" value={subAgentForm.full_name} onChange={e => setSubAgentForm({ ...subAgentForm, full_name: e.target.value })} required />
                  <input className="input-field" placeholder="الهاتف" value={subAgentForm.phone} onChange={e => setSubAgentForm({ ...subAgentForm, phone: e.target.value })} />
                </div>
                <button type="submit" disabled={submitting} className="btn-gold" style={{ width: '100%', height: 40, borderRadius: 10, border: 'none', cursor: 'pointer', fontWeight: 700 }}>
                  حفظ وإنشاء الحساب
                </button>
              </form>
            )}

            {transferAgentId !== null && (
              <form onSubmit={handleTransferBalance} style={{ background: '#0a0a0a', padding: 20, borderRadius: 15, border: '1px solid #c5a059', marginBottom: 20 }}>
                <h5 style={{ color: '#c5a059', marginTop: 0, marginBottom: 12 }}>تحويل رصيد لوكيل فرعي</h5>
                {message && <div style={{ background: 'rgba(212,175,55,0.1)', color: '#d4af37', padding: 10, borderRadius: 8, marginBottom: 10, textAlign: 'center', fontSize: 12 }}>{message}</div>}
                <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                  <input className="input-field" type="number" placeholder="المبلغ المراد تحويله (ل.س)" value={transferAmount} onChange={e => setTransferAmount(e.target.value)} required style={{ flex: 1 }} />
                  <button type="submit" disabled={submitting} className="btn-gold" style={{ padding: '10px 20px', borderRadius: 10, border: 'none', cursor: 'pointer', fontWeight: 700 }}>
                    تحويل الآن 💸
                  </button>
                  <button type="button" onClick={() => setTransferAgentId(null)} style={{ background: '#222', color: '#fff', border: 'none', padding: '10px 15px', borderRadius: 10, cursor: 'pointer' }}>
                    إلغاء
                  </button>
                </div>
              </form>
            )}

            {subAgents.length === 0 ? (
              <p style={{ color: '#666', textAlign: 'center', padding: 20 }}>لا يوجد وكلاء فرعيين مسجلين لديك.</p>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', color: '#fff', fontSize: 14, direction: 'rtl', textAlign: 'right' }}>
                  <thead>
                    <tr style={{ borderBottom: '2px solid #222', color: '#888' }}>
                      <th style={{ padding: '12px 8px' }}>الاسم الكامل</th>
                      <th style={{ padding: '12px 8px' }}>اسم المستخدم</th>
                      <th style={{ padding: '12px 8px' }}>الهاتف</th>
                      <th style={{ padding: '12px 8px' }}>الرصيد الحالي</th>
                      <th style={{ padding: '12px 8px' }}>الحالة</th>
                      <th style={{ padding: '12px 8px' }}>العمليات</th>
                    </tr>
                  </thead>
                  <tbody>
                    {subAgents.map(sa => (
                      <tr key={sa.id} style={{ borderBottom: '1px solid #1a1a1a' }}>
                        <td style={{ padding: '12px 8px', fontWeight: 700 }}>{sa.full_name}</td>
                        <td style={{ padding: '12px 8px', color: '#aaa' }}>@{sa.username}</td>
                        <td style={{ padding: '12px 8px', color: '#888' }}>{sa.phone || '—'}</td>
                        <td style={{ padding: '12px 8px', color: '#d4af37', fontWeight: 700 }}>{Number(sa.wallet_balance).toLocaleString('ar-SA')} ل.س</td>
                        <td style={{ padding: '12px 8px', color: sa.is_active ? '#22c55e' : '#ef4444' }}>{sa.is_active ? 'نشط' : 'موقوف'}</td>
                        <td style={{ padding: '12px 8px' }}>
                          <button onClick={() => { setTransferAgentId(sa.id); setTransferAmount(''); }} className="btn-gold" style={{ padding: '6px 12px', border: 'none', borderRadius: 8, cursor: 'pointer', fontSize: 12 }}>
                            تحويل رصيد
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ) : (
          <div>
            <h4 style={{ color: '#d4af37', margin: '0 0 15px 0', fontSize: 16 }}>🔍 البحث والاستعلام عن تفاصيل المشتركين</h4>
            <form onSubmit={handleSearchSub} style={{ display: 'flex', gap: 10, marginBottom: 20 }}>
              <input
                className="input-field"
                placeholder="ابحث باسم المشترك، اسم المستخدم، رقم الهاتف، أو الرقم الوطني..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                style={{ flex: 1, height: 45, background: '#1a1a1a', border: '1px solid #333', borderRadius: 10, color: '#fff', padding: '0 15px' }}
              />
              <button
                type="submit"
                disabled={searching}
                className="btn-gold"
                style={{ padding: '0 25px', height: 45, borderRadius: 10, border: 'none', cursor: 'pointer', fontWeight: 900 }}
              >
                {searching ? 'جاري البحث...' : 'بحث 🔍'}
              </button>
            </form>

            {searchedSubs.length === 0 ? (
              <p style={{ color: '#666', textAlign: 'center', padding: 30 }}>
                {searchQuery ? 'لا توجد نتائج تطابق بحثك.' : 'أدخل نص البحث أعلاه للاستعلام عن تفاصيل باقة وسرعة المشترك.'}
              </p>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 15 }}>
                {searchedSubs.map(sub => {
                  const expiry = new Date(sub.expiry_date);
                  const diffTime = expiry.getTime() - new Date().getTime();
                  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                  const isExpired = diffDays <= 0 || sub.status === 'expired';

                  return (
                    <div
                      key={sub.id}
                      style={{
                        background: '#0a0a0a',
                        border: `1px solid ${isExpired ? 'rgba(239,68,68,0.3)' : 'rgba(212,175,55,0.2)'}`,
                        borderRadius: 15,
                        padding: 20,
                        position: 'relative',
                        boxShadow: '0 4px 15px rgba(0,0,0,0.2)'
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
                        <div>
                          <div style={{ fontWeight: 900, fontSize: 16, color: '#fff' }}>{sub.fullname}</div>
                          <div style={{ color: '#888', fontSize: 12 }}>@{sub.username}</div>
                        </div>
                        <span
                          style={{
                            padding: '3px 10px',
                            borderRadius: 8,
                            fontSize: 11,
                            fontWeight: 700,
                            background: isExpired ? 'rgba(239,68,68,0.1)' : 'rgba(34,197,94,0.1)',
                            color: isExpired ? '#ef4444' : '#22c55e'
                          }}
                        >
                          {sub.status === 'active' ? 'نشط' : 'منتهي'}
                        </span>
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, fontSize: 12, borderTop: '1px solid #1a1a1a', paddingTop: 10, color: '#ccc' }}>
                        <div>
                          <span style={{ color: '#666' }}>نوع الاتصال:</span>{' '}
                          <strong style={{ color: '#fff' }}>
                            {sub.connection_type === 'hotspot' ? 'هوتسبوت' : 'PPPoE'}
                          </strong>
                        </div>
                        <div>
                          <span style={{ color: '#666' }}>الباقة / السرعة:</span>{' '}
                          <strong style={{ color: '#d4af37' }}>{sub.plan_name || 'باقة افتراضية'}</strong>
                        </div>
                        <div>
                          <span style={{ color: '#666' }}>سعر الباقة:</span>{' '}
                          <strong>{Number(sub.price).toLocaleString('ar-SA')} ل.س</strong>
                        </div>
                        <div>
                          <span style={{ color: '#666' }}>تاريخ الانتهاء:</span>{' '}
                          <strong style={{ color: isExpired ? '#ef4444' : '#fff' }}>
                            {new Date(sub.expiry_date).toLocaleDateString('ar-SA')}
                          </strong>
                        </div>
                        <div>
                          <span style={{ color: '#666' }}>الأيام المتبقية:</span>{' '}
                          <strong style={{ color: isExpired ? '#ef4444' : '#22c55e' }}>
                            {isExpired ? `منتهي منذ ${Math.abs(diffDays)} يوم` : `${diffDays} يوم`}
                          </strong>
                        </div>
                        <div>
                          <span style={{ color: '#666' }}>الهاتف:</span>{' '}
                          <span>{sub.phone || '—'}</span>
                        </div>
                        <div style={{ gridColumn: 'span 2', display: 'flex', gap: 15, background: 'rgba(255,255,255,0.02)', padding: 8, borderRadius: 8, marginTop: 5 }}>
                          <div>
                            <span style={{ color: '#666', fontSize: 11 }}>رصيد المحفظة:</span>{' '}
                            <span style={{ color: '#22c55e', fontWeight: 700 }}>{Number(sub.wallet_balance || 0).toLocaleString('ar-SA')} ل.س</span>
                          </div>
                          <div>
                            <span style={{ color: '#666', fontSize: 11 }}>الديون المترتبة:</span>{' '}
                            <span style={{ color: '#ef4444', fontWeight: 700 }}>{Number(sub.remaining_debt || 0).toLocaleString('ar-SA')} ل.س</span>
                          </div>
                        </div>
                      </div>

                      <div style={{ marginTop: 15, textAlign: 'left' }}>
                        <Link
                          href={`/agent/billing?username=${sub.username}`}
                          className="btn-gold"
                          style={{
                            padding: '6px 15px',
                            borderRadius: 8,
                            fontSize: 11,
                            fontWeight: 700,
                            textDecoration: 'none',
                            display: 'inline-block'
                          }}
                        >
                          <i className="fas fa-cash-register" style={{ marginLeft: 4 }} /> شحن / تجديد الباقة
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

