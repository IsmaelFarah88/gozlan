'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

interface User {
  id: number;
  username: string;
  full_name: string;
  role: string;
  phone: string;
  wallet_balance: number;
  is_active: number;
  credit_limit?: number;
  commission_rate?: number;
}

interface PaymentRequest {
  id: number;
  subscriber_name: string;
  amount: number;
  status: string;
  bill_id: number | null;
  created_at: string;
}

interface Bill {
  id: number;
  subscriber_name: string;
  amount: number;
  amount_paid: number;
  status: string;
  paid_at: string;
  paid_from: string;
}

export default function AdminAgents() {
  const [agents, setAgents] = useState<User[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [requests, setRequests] = useState<PaymentRequest[]>([]);
  const [bills, setBills] = useState<Bill[]>([]);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [form, setForm] = useState({ username: '', password: '', full_name: '', phone: '', credit_limit: 0, commission_rate: 0 });
  const [editingAgent, setEditingAgent] = useState<User | null>(null);

  const fetchData = async () => {
    const res = await fetch('/api/users?role=agent');
    const data = await res.json();
    setAgents(data.users || []);
  };

  useEffect(() => { fetchData(); }, []);

  const fetchAgentDetails = async (agentId: number) => {
    setLoadingDetails(true);
    const [reqRes, billRes] = await Promise.all([
      fetch(`/api/payment-requests?agent_id=${agentId}`),
      fetch(`/api/bills?paid_by=${agentId}`),
    ]);
    const reqData = await reqRes.json();
    const billData = await billRes.json();
    setRequests(reqData.requests || []);
    setBills(billData.bills || []);
    setLoadingDetails(false);
  };

  const toggleExpand = (id: number) => {
    if (expandedId === id) {
      setExpandedId(null);
      setEditingAgent(null);
    } else {
      setExpandedId(id);
      const agent = agents.find(a => a.id === id);
      setEditingAgent(agent ? { ...agent } : null);
      fetchAgentDetails(id);
    }
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...form, role: 'agent' }),
    });
    if (res.ok) {
      setShowAdd(false);
      setForm({ username: '', password: '', full_name: '', phone: '', credit_limit: 0, commission_rate: 0 });
      fetchData();
    }
  };

  const handleUpdateAgent = async (id: number) => {
    if (!editingAgent) return;
    const res = await fetch('/api/users', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id,
        full_name: editingAgent.full_name,
        phone: editingAgent.phone,
        credit_limit: editingAgent.credit_limit,
        commission_rate: editingAgent.commission_rate,
        is_active: editingAgent.is_active,
      }),
    });
    if (res.ok) {
      alert('تم تحديث إعدادات الوكيل بنجاح');
      fetchData();
    } else {
      const err = await res.json();
      alert(`خطأ أثناء التحديث: ${err.error || 'خطأ غير معروف'}`);
    }
  };

  return (
    <div>
      <div className="flex flex-col sm:flex-row gap-[12px] justify-between items-start sm:items-center mb-[20px]">
        <h2 style={{ color: '#d4af37', margin: 0 }}>إدارة الوكلاء (مراكز الدفع)</h2>
        <button onClick={() => setShowAdd(!showAdd)} className="btn-gold w-full sm:w-auto text-center" style={{ padding: '10px 20px', border: 'none', borderRadius: 12, cursor: 'pointer', fontWeight: 700 }}>
          <i className="fas fa-plus" /> إضافة وكيل
        </button>
      </div>

      {showAdd && (
        <div style={{ background: '#111', border: '1px solid #d4af37', borderRadius: 15, padding: 20, marginBottom: 20 }}>
          <form onSubmit={handleAdd} className="grid grid-cols-1 sm:grid-cols-2 gap-[10px]">
            <input className="input-field" placeholder="اسم المستخدم" value={form.username} onChange={e => setForm({ ...form, username: e.target.value })} required />
            <input className="input-field" type="password" placeholder="كلمة المرور" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} required />
            <input className="input-field" placeholder="الاسم الكامل" value={form.full_name} onChange={e => setForm({ ...form, full_name: e.target.value })} required />
            <input className="input-field" placeholder="رقم الهاتف" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} />
            <input className="input-field" type="number" placeholder="حد الائتمان المالي (ل.س)" value={form.credit_limit || ''} onChange={e => setForm({ ...form, credit_limit: Number(e.target.value) })} />
            <input className="input-field" type="number" step="0.1" placeholder="نسبة العمولة (%)" value={form.commission_rate || ''} onChange={e => setForm({ ...form, commission_rate: Number(e.target.value) })} />
            <button type="submit" className="btn-gold" style={{ gridColumn: 'span 2', padding: 12, border: 'none', borderRadius: 12, cursor: 'pointer', fontWeight: 700 }}>
              <i className="fas fa-save" /> حفظ
            </button>
          </form>
        </div>
      )}

      <div style={{ display: 'grid', gap: 15 }}>
        {agents.map(agent => (
          <div key={agent.id}>
            <div
              onClick={() => toggleExpand(agent.id)}
              className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-[15px] p-[20px] bg-[#111] border rounded-[15px] cursor-pointer transition-all duration-200"
              style={{
                borderColor: expandedId === agent.id ? '#d4af37' : '#222',
              }}
            >
              <div>
                <div style={{ fontWeight: 900, color: '#fff' }}>{agent.full_name}</div>
                <div style={{ color: '#888', fontSize: 13 }}>
                  @{agent.username} | {agent.phone || '—'}
                  {agent.credit_limit ? ` | حد الائتمان: ${Number(agent.credit_limit).toLocaleString('ar-SA')} ل.س` : ''}
                  {agent.commission_rate ? ` | عمولة: ${agent.commission_rate}%` : ''}
                </div>
              </div>
              <div className="flex items-center justify-between sm:justify-end w-full sm:w-auto gap-[15px] border-t border-[#222] sm:border-0 pt-[10px] sm:pt-0">
                <div className="text-right sm:text-left">
                  <div style={{ color: '#d4af37', fontWeight: 700 }}>{agent.wallet_balance.toLocaleString('ar-SA')} ل.س</div>
                  <div style={{ color: agent.is_active ? '#22c55e' : '#ef4444', fontSize: 12 }}>
                    {agent.is_active ? 'نشط' : 'موقوف'}
                  </div>
                </div>
                <i className={`fas fa-chevron-${expandedId === agent.id ? 'up' : 'down'}`} style={{ color: '#666', fontSize: 12 }} />
              </div>
            </div>

            {expandedId === agent.id && (
              <div style={{ marginTop: 10, padding: '0 20px' }}>
                {loadingDetails ? (
                  <p style={{ color: '#666', textAlign: 'center', padding: 20 }}>جاري التحميل...</p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-[15px]">
                    {/* Settings Form */}
                    <div style={{ background: '#0a0a0a', borderRadius: 12, border: '1px solid #222', padding: 15, gridColumn: 'span 2' }}>
                      <h4 style={{ color: '#d4af37', margin: '0 0 10px 0', fontSize: 14 }}>
                        <i className="fas fa-cog" /> إعدادات الوكيل والعمولة
                      </h4>
                      {editingAgent && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-[12px]">
                          <div>
                            <label style={{ color: '#888', fontSize: 11, display: 'block', marginBottom: 4 }}>الاسم الكامل</label>
                            <input className="input-field" value={editingAgent.full_name} onChange={e => setEditingAgent({ ...editingAgent, full_name: e.target.value })} />
                          </div>
                          <div>
                            <label style={{ color: '#888', fontSize: 11, display: 'block', marginBottom: 4 }}>الهاتف</label>
                            <input className="input-field" value={editingAgent.phone || ''} onChange={e => setEditingAgent({ ...editingAgent, phone: e.target.value })} />
                          </div>
                          <div>
                            <label style={{ color: '#888', fontSize: 11, display: 'block', marginBottom: 4 }}>حد الائتمان (ل.س)</label>
                            <input className="input-field" type="number" value={editingAgent.credit_limit || 0} onChange={e => setEditingAgent({ ...editingAgent, credit_limit: Number(e.target.value) })} />
                          </div>
                          <div>
                            <label style={{ color: '#888', fontSize: 11, display: 'block', marginBottom: 4 }}>نسبة العمولة (%)</label>
                            <input className="input-field" type="number" step="0.1" value={editingAgent.commission_rate || 0} onChange={e => setEditingAgent({ ...editingAgent, commission_rate: Number(e.target.value) })} />
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 15 }}>
                            <input type="checkbox" id={`active-${agent.id}`} checked={!!editingAgent.is_active} onChange={e => setEditingAgent({ ...editingAgent, is_active: e.target.checked ? 1 : 0 })} />
                            <label htmlFor={`active-${agent.id}`} style={{ color: '#fff', fontSize: 12, cursor: 'pointer' }}>حساب نشط</label>
                          </div>
                          <div className="col-span-full flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-[10px] mt-[15px]">
                            <Link
                              href={`/admin/agents/${agent.id}`}
                              style={{
                                padding: '10px 15px',
                                borderRadius: 8,
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: 6,
                                fontSize: 13,
                                textDecoration: 'none',
                                background: 'rgba(212, 175, 55, 0.1)',
                                border: '1px solid #d4af37',
                                color: '#d4af37',
                                fontWeight: 700,
                              }}
                            >
                              <i className="fas fa-user-circle" /> عرض الملف الشخصي والسجل
                            </Link>
                            <a
                              href={`/admin/agents/${agent.id}/print`}
                              target="_blank"
                              rel="noopener noreferrer"
                              style={{
                                padding: '10px 15px',
                                borderRadius: 8,
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: 6,
                                fontSize: 13,
                                textDecoration: 'none',
                                background: 'linear-gradient(135deg, #16a34a 0%, #15803d 100%)',
                                color: '#fff',
                                fontWeight: 700,
                              }}
                            >
                              <i className="fas fa-print" /> طباعة كشف الحساب (PDF)
                            </a>
                            <button onClick={() => handleUpdateAgent(agent.id)} className="btn-gold" style={{ padding: '10px 20px', border: 'none', borderRadius: 8, cursor: 'pointer', fontWeight: 700 }}>
                              حفظ التغييرات
                            </button>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Payment Requests */}
                    <div style={{ background: '#0a0a0a', borderRadius: 12, border: '1px solid #222', padding: 15 }}>
                      <h4 style={{ color: '#d4af37', margin: '0 0 10px 0', fontSize: 14 }}>
                        <i className="fas fa-hand-holding-usd" /> طلبات الدفع
                      </h4>
                      {requests.length === 0 ? (
                        <p style={{ color: '#666', fontSize: 12 }}>لا توجد طلبات</p>
                      ) : (
                        <div style={{ maxHeight: 250, overflowY: 'auto' }}>
                          {requests.map(req => (
                            <div key={req.id} style={{
                              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                              padding: '8px 0', borderBottom: '1px solid #1a1a1a', fontSize: 12,
                            }}>
                              <div>
                                <div style={{ color: '#fff', fontWeight: 600 }}>{req.subscriber_name}</div>
                                <div style={{ color: '#d4af37' }}>{Number(req.amount).toLocaleString('ar-SA')} ل.س</div>
                              </div>
                              <span style={{
                                padding: '2px 8px', borderRadius: 8, fontSize: 10, fontWeight: 700,
                                background: req.status === 'approved' ? 'rgba(34,197,94,0.2)' : req.status === 'rejected' ? 'rgba(239,68,68,0.2)' : 'rgba(212,175,55,0.2)',
                                color: req.status === 'approved' ? '#22c55e' : req.status === 'rejected' ? '#ef4444' : '#d4af37',
                              }}>
                                {req.status === 'pending' ? 'معلق' : req.status === 'approved' ? 'مقبول' : 'مرفوض'}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Bills */}
                    <div style={{ background: '#0a0a0a', borderRadius: 12, border: '1px solid #222', padding: 15 }}>
                      <h4 style={{ color: '#f59e0b', margin: '0 0 10px 0', fontSize: 14 }}>
                        <i className="fas fa-file-invoice-dollar" /> فواتير مدفوعة
                      </h4>
                      {bills.length === 0 ? (
                        <p style={{ color: '#666', fontSize: 12 }}>لا توجد فواتير</p>
                      ) : (
                        <div style={{ maxHeight: 250, overflowY: 'auto' }}>
                          {bills.map(bill => (
                            <div key={bill.id} style={{
                              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                              padding: '8px 0', borderBottom: '1px solid #1a1a1a', fontSize: 12,
                            }}>
                              <div>
                                <div style={{ color: '#fff', fontWeight: 600 }}>{bill.subscriber_name}</div>
                                <div style={{ color: '#f59e0b' }}>{Number(bill.amount_paid).toLocaleString('ar-SA')} ل.س</div>
                              </div>
                              <div style={{ textAlign: 'left' }}>
                                <div style={{ color: bill.status === 'paid' ? '#22c55e' : '#888', fontSize: 10 }}>
                                  {bill.paid_from === 'wallet' ? 'محفظة' : bill.paid_from === 'debt' ? 'دين' : 'كاش'}
                                </div>
                                <div style={{ color: '#666', fontSize: 10 }}>
                                  {bill.paid_at ? new Date(bill.paid_at).toLocaleDateString('ar-SA') : ''}
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
        {agents.length === 0 && (
          <p style={{ color: '#666', textAlign: 'center', padding: 40 }}>لا يوجد وكلاء بعد</p>
        )}
      </div>
    </div>
  );
}
