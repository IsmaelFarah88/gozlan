'use client';

import { useEffect, useState } from 'react';

interface User {
  id: number;
  username: string;
  full_name: string;
  role: string;
  phone: string;
  wallet_balance: number;
  credit_limit?: number;
}

interface Subscriber {
  id: number;
  username: string;
  fullname: string;
  phone: string;
  expiry_date: string;
  plan_name: string;
  price: number;
  remaining_debt: number;
  connection_type: string;
}

interface Sale {
  id: number;
  subscriber_id: number;
  subscriber_name: string;
  subscriber_username: string;
  plan_name: string;
  plan_price: number;
  amount_paid: number;
  remaining_debt: number;
  renewal_date: string;
  payer_name?: string;
  payment_method?: string;
}

interface MonthlyReport {
  month: string;
  count: number;
  total: number;
  total_debt: number;
}

export default function AdminSales() {
  const [activeTab, setActiveTab] = useState<'general' | 'agent' | 'subscriber'>('general');
  const [generalView, setGeneralView] = useState('today');

  // Core data states
  const [sales, setSales] = useState<Sale[]>([]);
  const [months, setMonths] = useState<MonthlyReport[]>([]);
  const [totalSales, setTotalSales] = useState(0);
  const [totalDebt, setTotalDebt] = useState(0);

  // Custom date ranges
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Lists for selection
  const [agents, setAgents] = useState<User[]>([]);
  const [subscribers, setSubscribers] = useState<Subscriber[]>([]);
  
  // Selected reporting entities
  const [selectedAgentId, setSelectedAgentId] = useState<number | null>(null);
  const [selectedSubId, setSelectedSubId] = useState<number | null>(null);

  // Print overlays
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [printType, setPrintType] = useState<'agent' | 'subscriber' | 'general'>('general');

  // Fetch agents list
  const fetchAgents = async () => {
    const res = await fetch('/api/users?role=agent');
    if (res.ok) {
      const data = await res.json();
      setAgents(data.users || []);
    }
  };

  // Fetch subscribers list
  const fetchSubscribersList = async () => {
    const res = await fetch('/api/subscribers');
    if (res.ok) {
      const data = await res.json();
      setSubscribers(data.subscribers || []);
    }
  };

  // Fetch general sales logs
  const fetchGeneralSales = async (type: string, start?: string, end?: string) => {
    let url = `/api/sales?type=${type}`;
    if (type === 'custom' && start && end) {
      url += `&start_date=${start}&end_date=${end}`;
    }
    const res = await fetch(url);
    const data = await res.json();
    if (type === 'monthly') {
      setMonths(data.months || []);
      setSales([]);
    } else {
      setSales(data.sales || []);
      setTotalSales(data.total || 0);
      setTotalDebt(data.total_debt || 0);
    }
  };

  // Fetch agent-specific sales logs
  const fetchAgentSales = async (agentId: number) => {
    const res = await fetch(`/api/sales?agent_id=${agentId}`);
    const data = await res.json();
    setSales(data.sales || []);
    setTotalSales(data.total || 0);
    setTotalDebt(data.total_debt || 0);
  };

  // Fetch subscriber-specific sales logs
  const fetchSubscriberSales = async (subId: number) => {
    const res = await fetch(`/api/sales?subscriber_id=${subId}`);
    const data = await res.json();
    setSales(data.sales || []);
    setTotalSales(data.total || 0);
    setTotalDebt(data.total_debt || 0);
  };

  useEffect(() => {
    fetchAgents();
    fetchSubscribersList();
  }, []);

  useEffect(() => {
    if (activeTab === 'general') {
      if (generalView === 'custom') {
        if (startDate && endDate) {
          fetchGeneralSales('custom', startDate, endDate);
        }
      } else {
        fetchGeneralSales(generalView);
      }
    } else if (activeTab === 'agent') {
      if (selectedAgentId) fetchAgentSales(selectedAgentId);
      else { setSales([]); setTotalSales(0); setTotalDebt(0); }
    } else if (activeTab === 'subscriber') {
      if (selectedSubId) fetchSubscriberSales(selectedSubId);
      else { setSales([]); setTotalSales(0); setTotalDebt(0); }
    }
  }, [activeTab, generalView, selectedAgentId, selectedSubId, startDate, endDate]);

  // Export CSV function for general view
  const exportCSV = async () => {
    const today = new Date().toISOString().split('T')[0];
    const rows = sales;
    if (rows.length === 0) { alert('لا توجد مبيعات في القائمة لتصديرها'); return; }

    const csv = [
      'المشترك,اليوزر,المبلغ,الديون,التاريخ,الدافع',
      ...rows.map((r: Sale) =>
        `"${r.subscriber_name || ''}","${r.subscriber_username || ''}",${r.amount_paid},${r.remaining_debt || 0},${r.renewal_date},"${r.payer_name || '—'}"`
      ),
    ].join('\n');

    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Ghazlan_Sales_Report_${today}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Get selected objects for details rendering
  const selectedAgent = agents.find(a => a.id === selectedAgentId);
  const selectedSub = subscribers.find(s => s.id === selectedSubId);

  return (
    <div>
      {/* 1. Main Navigation Tab selectors */}
      <div style={{ display: 'flex', background: '#111111', border: '1px solid #222222', borderRadius: 15, padding: 4, marginBottom: 20, maxWidth: 600 }}>
        {[
          { key: 'general', label: '📊 التقارير العامة', color: '#d4af37' },
          { key: 'agent', label: '🛡️ تقارير الوكلاء التفصيلية', color: '#d4af37' },
          { key: 'subscriber', label: '👤 تقارير المشتركين التفصيلية', color: '#d4af37' }
        ].map(tab => (
          <button
            key={tab.key}
            onClick={() => {
              setActiveTab(tab.key as any);
              setSales([]);
              setTotalSales(0);
              setTotalDebt(0);
            }}
            style={{
              flex: 1,
              padding: '10px 15px',
              borderRadius: 12,
              border: 'none',
              cursor: 'pointer',
              fontSize: 12,
              fontWeight: 700,
              background: activeTab === tab.key ? 'rgba(212, 175, 55, 0.08)' : 'transparent',
              color: activeTab === tab.key ? tab.color : '#9ca3af',
              transition: 'all 0.2s'
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* 2. TAB CONTENT: GENERAL SALES */}
      {activeTab === 'general' && (
        <>
          <div style={{ display: 'flex', gap: 10, marginBottom: 20, flexWrap: 'wrap', alignItems: 'center' }}>
            {[
              { key: 'today', label: 'مبيعات اليوم' },
              { key: 'month', label: 'مبيعات هذا الشهر' },
              { key: 'monthly', label: 'الأرباح الشهرية التراكمية' },
              { key: 'custom', label: 'فترة مخصصة 🗓️' },
            ].map(btn => (
              <button
                key={btn.key}
                onClick={() => setGeneralView(btn.key)}
                style={{
                  padding: '8px 20px', borderRadius: 10, cursor: 'pointer', fontSize: 13,
                  background: generalView === btn.key ? '#d4af37' : '#111111',
                  color: generalView === btn.key ? '#000' : '#9ca3af',
                  fontWeight: generalView === btn.key ? 900 : 600,
                  border: `1px solid ${generalView === btn.key ? '#d4af37' : '#222222'}`,
                  transition: 'all 0.2s'
                }}
              >
                {btn.label}
              </button>
            ))}
            <button 
              onClick={exportCSV} 
              style={{
                padding: '8px 20px', borderRadius: 10, cursor: 'pointer',
                background: 'rgba(34,197,94,0.1)', color: '#22c55e', border: '1px solid #22c55e',
                fontWeight: 700, fontSize: 13, display: 'inline-flex', alignItems: 'center', gap: 6
              }}
            >
              <i className="fas fa-file-export" /> تصدير CSV
            </button>
          </div>

          {/* Custom Date Picker inputs */}
          {generalView === 'custom' && (
            <div style={{ display: 'flex', gap: 15, alignItems: 'center', background: '#111111', border: '1px solid #222222', borderRadius: 15, padding: 15, marginBottom: 20, flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: 12, color: '#888' }}>من تاريخ:</span>
                <input 
                  type="date" 
                  className="input-field" 
                  value={startDate} 
                  onChange={e => setStartDate(e.target.value)} 
                  style={{ width: 160, padding: '6px 12px', fontSize: 13 }}
                />
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: 12, color: '#888' }}>إلى تاريخ:</span>
                <input 
                  type="date" 
                  className="input-field" 
                  value={endDate} 
                  onChange={e => setEndDate(e.target.value)} 
                  style={{ width: 160, padding: '6px 12px', fontSize: 13 }}
                />
              </div>
              <button
                onClick={() => fetchGeneralSales('custom', startDate, endDate)}
                className="btn-gold"
                style={{ padding: '6px 20px', borderRadius: 10, fontSize: 13, cursor: 'pointer' }}
              >
                تطبيق الفلترة
              </button>
            </div>
          )}

          {generalView !== 'monthly' && (
            <>
              {/* KPI Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-[15px] mb-[20px]">
                <div style={{ background: '#111111', border: '1px solid #222222', borderRight: '5px solid #22c55e', padding: '15px 20px', borderRadius: 12 }}>
                  <span style={{ color: '#888', fontSize: 12, fontWeight: 600 }}>💰 إجمالي المدفوع المحصّل</span>
                  <h2 style={{ color: '#22c55e', margin: '5px 0 0', fontWeight: 900 }}>
                    {totalSales.toLocaleString('ar-SA')} ل.س
                  </h2>
                </div>
                <div style={{ background: '#111111', border: '1px solid #222222', borderRight: '5px solid #ef4444', padding: '15px 20px', borderRadius: 12 }}>
                  <span style={{ color: '#888', fontSize: 12, fontWeight: 600 }}>⚠️ إجمالي الديون المترتبة</span>
                  <h2 style={{ color: '#ef4444', margin: '5px 0 0', fontWeight: 900 }}>
                    {totalDebt.toLocaleString('ar-SA')} ل.س
                  </h2>
                </div>
              </div>

              {/* Visual Analytics Widgets */}
              {sales.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-[15px] mb-[25px]">
                  {/* Card 1: Collection Health */}
                  {(() => {
                    const collectionRate = totalSales + totalDebt > 0 ? (totalSales / (totalSales + totalDebt)) * 100 : 100;
                    return (
                      <div style={{ background: '#111111', border: '1px solid #222222', borderRadius: 18, padding: 20 }}>
                        <h3 style={{ color: '#d4af37', marginBottom: 15, fontSize: 14, fontWeight: 700 }}>
                          <i className="fas fa-gauge-high" /> مؤشر تحصيل الإيرادات
                        </h3>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: '#888', marginBottom: 6 }}>
                          <span>نسبة التحصيل النظري</span>
                          <span style={{ color: '#22c55e', fontWeight: 800 }}>{collectionRate.toFixed(1)}%</span>
                        </div>
                        <div style={{ width: '100%', height: 10, background: '#1a1a1a', borderRadius: 5, overflow: 'hidden', marginBottom: 12 }}>
                          <div style={{
                            width: `${collectionRate}%`,
                            height: '100%',
                            background: 'linear-gradient(90deg, #b38b1b, #d4af37)',
                            boxShadow: '0 0 8px rgba(212, 175, 55, 0.5)',
                            borderRadius: 5
                          }} />
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, fontSize: 11 }}>
                          <div>
                            <span style={{ color: '#888' }}>💰 المحصل:</span>
                            <div style={{ color: '#22c55e', fontWeight: 700 }}>{totalSales.toLocaleString('ar-SA')} ل.س</div>
                          </div>
                          <div>
                            <span style={{ color: '#888' }}>⚠️ ذمم معلقة:</span>
                            <div style={{ color: '#ef4444', fontWeight: 700 }}>{totalDebt.toLocaleString('ar-SA')} ل.س</div>
                          </div>
                        </div>
                      </div>
                    );
                  })()}

                  {/* Card 2: Top Selling Agents Leaderboard */}
                  {(() => {
                    const agentPerformance = sales.reduce((acc: Record<string, { name: string; count: number; total: number }>, s) => {
                      const key = s.payer_name || 'المدير العام';
                      if (!acc[key]) acc[key] = { name: key, count: 0, total: 0 };
                      acc[key].count += 1;
                      acc[key].total += Number(s.amount_paid || 0);
                      return acc;
                    }, {});
                    const sortedAgents = Object.values(agentPerformance).sort((a, b) => b.total - a.total).slice(0, 3);
                    return (
                      <div style={{ background: '#111111', border: '1px solid #222222', borderRadius: 18, padding: 20 }}>
                        <h3 style={{ color: '#d4af37', marginBottom: 15, fontSize: 14, fontWeight: 700 }}>
                          <i className="fas fa-trophy" /> متصدرين مبيعات الوكلاء
                        </h3>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                          {sortedAgents.map((ag, idx) => {
                            const medals = ['🥇', '🥈', '🥉'];
                            return (
                              <div key={ag.name} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: 6, borderBottom: idx < sortedAgents.length - 1 ? '1px solid #222' : 'none' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                  <span style={{ fontSize: 13 }}>{medals[idx]}</span>
                                  <span style={{ color: '#fff', fontSize: 12, fontWeight: 700 }}>{ag.name}</span>
                                </div>
                                <div style={{ textAlign: 'left' }}>
                                  <div style={{ color: '#d4af37', fontSize: 12, fontWeight: 900 }}>{ag.total.toLocaleString('ar-SA')} ل.س</div>
                                  <div style={{ color: '#888', fontSize: 9 }}>{ag.count} عمليات</div>
                                </div>
                              </div>
                            );
                          })}
                          {sortedAgents.length === 0 && (
                            <p style={{ color: '#666', textAlign: 'center', padding: 10, fontSize: 11 }}>لا توجد مبيعات مسجلة</p>
                          )}
                        </div>
                      </div>
                    );
                  })()}

                  {/* Card 3: Subscription Plan Demand */}
                  {(() => {
                    const planPerformance = sales.reduce((acc: Record<string, { name: string; count: number; total: number }>, s) => {
                      const key = s.plan_name || 'باقة مخصصة';
                      if (!acc[key]) acc[key] = { name: key, count: 0, total: 0 };
                      acc[key].count += 1;
                      acc[key].total += Number(s.amount_paid || 0);
                      return acc;
                    }, {});
                    const totalCount = Object.values(planPerformance).reduce((sum, p) => sum + p.count, 0) || 1;
                    const sortedPlans = Object.values(planPerformance).sort((a, b) => b.count - a.count).slice(0, 3);
                    return (
                      <div style={{ background: '#111111', border: '1px solid #222222', borderRadius: 18, padding: 20 }}>
                        <h3 style={{ color: '#d4af37', marginBottom: 15, fontSize: 14, fontWeight: 700 }}>
                          <i className="fas fa-cubes" /> الباقات الأكثر طلباً
                        </h3>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                          {sortedPlans.map((pl) => {
                            const pct = (pl.count / totalCount) * 100;
                            return (
                              <div key={pl.name}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 4 }}>
                                  <span style={{ color: '#fff', fontWeight: 700 }}>{pl.name}</span>
                                  <span style={{ color: '#888' }}>{pl.count} تجديد ({pct.toFixed(0)}%)</span>
                                </div>
                                <div style={{ width: '100%', height: 6, background: '#1a1a1a', borderRadius: 3, overflow: 'hidden' }}>
                                  <div style={{ width: `${pct}%`, height: '100%', background: '#d4af37', borderRadius: 3 }} />
                                </div>
                              </div>
                            );
                          })}
                          {sortedPlans.length === 0 && (
                            <p style={{ color: '#666', textAlign: 'center', padding: 10, fontSize: 11 }}>لا توجد بيانات مبيعات</p>
                          )}
                        </div>
                      </div>
                    );
                  })()}
                </div>
              )}
            </>
          )}

          {/* SVG Bar Chart for monthly aggregates */}
          {generalView === 'monthly' && months.length > 0 && (
            <div style={{ background: '#111111', border: '1px solid #222222', borderRadius: 18, padding: 20, marginBottom: 20 }}>
              <h3 style={{ color: '#d4af37', marginBottom: 20, fontSize: 15, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
                <i className="fas fa-chart-bar" /> رسم بياني للمبيعات والأرباح الشهرية التراكمية
              </h3>
              {(() => {
                const maxTotal = Math.max(...months.map(m => Number(m.total))) || 1;
                return (
                  <div style={{ display: 'flex', alignItems: 'flex-end', height: 220, gap: 20, padding: '15px 0', overflowX: 'auto' }}>
                    {months.map(m => {
                      const heightPct = (Number(m.total) / maxTotal) * 100;
                      return (
                        <div key={m.month} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', minWidth: 70 }}>
                          <div style={{ color: '#22c55e', fontSize: 10, fontWeight: 700, marginBottom: 5 }}>
                            {Math.round(m.total / 1000).toLocaleString('ar-SA')}k
                          </div>
                          <div style={{
                            width: 35,
                            height: `${heightPct * 1.3}px`, // Max height around 130px
                            maxHeight: 130,
                            background: 'linear-gradient(180deg, #d4af37 0%, #b38b1b 100%)',
                            borderRadius: '6px 6px 0 0',
                            boxShadow: '0 0 10px rgba(212, 175, 55, 0.2)',
                            transition: 'all 0.3s'
                          }} />
                          <div style={{ color: '#888', fontSize: 10, marginTop: 8, fontWeight: 700 }}>
                            {m.month}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              })()}
            </div>
          )}
        </>
      )}

      {/* 3. TAB CONTENT: DETAILED AGENT REPORTS */}
      {activeTab === 'agent' && (
        <div style={{ background: '#111111', border: '1px solid #222222', borderRadius: 16, padding: 20, marginBottom: 20 }}>
          <div style={{ display: 'flex', gap: 15, alignItems: 'center', marginBottom: 20, flexWrap: 'wrap' }}>
            <span style={{ color: '#fff', fontSize: 13 }}>تصفية تقرير وكيل:</span>
            <select
              className="input-field"
              value={selectedAgentId || ''}
              onChange={e => setSelectedAgentId(e.target.value ? parseInt(e.target.value) : null)}
              style={{ maxWidth: 300, margin: 0 }}
            >
              <option value="">-- اختر الوكيل من القائمة --</option>
              {agents.map(a => (
                <option key={a.id} value={a.id}>{a.full_name} (@{a.username})</option>
              ))}
            </select>
            {selectedAgentId && (
              <button
                onClick={() => { setPrintType('agent'); setShowPrintModal(true); }}
                className="btn-outline-gold"
                style={{
                  padding: '8px 18px', borderRadius: 10,
                  fontSize: 13, cursor: 'pointer'
                }}
              >
                <i className="fas fa-print" /> استخراج تقرير وكيل (PDF)
              </button>
            )}
          </div>

          {selectedAgent && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-[15px] mb-[20px]">
              <div style={{ background: '#1a1a1a', border: '1px solid #222222', padding: '12px 18px', borderRadius: 12 }}>
                <span style={{ color: '#888', fontSize: 11 }}>💳 رصيد محفظة الوكيل</span>
                <h3 style={{ color: Number(selectedAgent.wallet_balance) >= 0 ? '#22c55e' : '#ef4444', margin: '4px 0 0', fontWeight: 800 }}>
                  {Number(selectedAgent.wallet_balance).toLocaleString('ar-SA')} ل.س
                </h3>
              </div>
              <div style={{ background: '#1a1a1a', border: '1px solid #222222', padding: '12px 18px', borderRadius: 12 }}>
                <span style={{ color: '#888', fontSize: 11 }}>🛡️ حد الائتمان (السحب الآجل)</span>
                <h3 style={{ color: '#d4af37', margin: '4px 0 0', fontWeight: 800 }}>
                  {Number(selectedAgent.credit_limit || 0).toLocaleString('ar-SA')} ل.س
                </h3>
              </div>
              <div style={{ background: '#1a1a1a', border: '1px solid #222222', padding: '12px 18px', borderRadius: 12 }}>
                <span style={{ color: '#888', fontSize: 11 }}>📈 إجمالي مبيعات الوكيل</span>
                <h3 style={{ color: '#3b82f6', margin: '4px 0 0', fontWeight: 800 }}>
                  {totalSales.toLocaleString('ar-SA')} ل.س
                </h3>
              </div>
              <div style={{ background: '#1a1a1a', border: '1px solid #222222', padding: '12px 18px', borderRadius: 12 }}>
                <span style={{ color: '#888', fontSize: 11 }}>📋 ديون المشتركين التابعين له</span>
                <h3 style={{ color: '#ef4444', margin: '4px 0 0', fontWeight: 800 }}>
                  {totalDebt.toLocaleString('ar-SA')} ل.س
                </h3>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 4. TAB CONTENT: DETAILED SUBSCRIBER REPORTS */}
      {activeTab === 'subscriber' && (
        <div style={{ background: '#111111', border: '1px solid #222222', borderRadius: 16, padding: 20, marginBottom: 20 }}>
          <div style={{ display: 'flex', gap: 15, alignItems: 'center', marginBottom: 20, flexWrap: 'wrap' }}>
            <span style={{ color: '#fff', fontSize: 13 }}>تصفية تقرير مشترك:</span>
            <select
              className="input-field"
              value={selectedSubId || ''}
              onChange={e => setSelectedSubId(e.target.value ? parseInt(e.target.value) : null)}
              style={{ maxWidth: 300, margin: 0 }}
            >
              <option value="">-- اكتب أو اختر المشترك --</option>
              {subscribers.map(s => (
                <option key={s.id} value={s.id}>{s.fullname} (@{s.username})</option>
              ))}
            </select>
            {selectedSubId && (
              <button
                onClick={() => { setPrintType('subscriber'); setShowPrintModal(true); }}
                className="btn-outline-gold"
                style={{
                  padding: '8px 18px', borderRadius: 10,
                  fontSize: 13, cursor: 'pointer'
                }}
              >
                <i className="fas fa-print" /> كشف حساب مشترك (PDF)
              </button>
            )}
          </div>

          {selectedSub && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-[15px] mb-[20px]">
              <div style={{ background: '#1a1a1a', border: '1px solid #222222', padding: '12px 18px', borderRadius: 12 }}>
                <span style={{ color: '#888', fontSize: 11 }}>📦 الباقة الحالية</span>
                <h3 style={{ color: '#d4af37', margin: '4px 0 0', fontWeight: 800 }}>{selectedSub.plan_name || '—'}</h3>
              </div>
              <div style={{ color: '#fff', background: '#1a1a1a', border: '1px solid #222222', padding: '12px 18px', borderRadius: 12 }}>
                <span style={{ color: '#888', fontSize: 11 }}>📅 تاريخ انتهاء الباقة</span>
                <h3 style={{ margin: '4px 0 0', fontWeight: 800 }}>{selectedSub.expiry_date ? new Date(selectedSub.expiry_date).toLocaleDateString('ar-SA') : '—'}</h3>
              </div>
              <div style={{ background: '#1a1a1a', border: '1px solid #222222', padding: '12px 18px', borderRadius: 12 }}>
                <span style={{ color: '#888', fontSize: 11 }}>💳 إجمالي المدفوعات التراكمية</span>
                <h3 style={{ color: '#22c55e', margin: '4px 0 0', fontWeight: 800 }}>
                  {totalSales.toLocaleString('ar-SA')} ل.س
                </h3>
              </div>
              <div style={{ background: '#1a1a1a', border: '1px solid #222222', padding: '12px 18px', borderRadius: 12 }}>
                <span style={{ color: '#888', fontSize: 11 }}>📝 الديون المترتبة على حسابه</span>
                <h3 style={{ color: '#ef4444', margin: '4px 0 0', fontWeight: 800 }}>
                  {Number(selectedSub.remaining_debt || 0).toLocaleString('ar-SA')} ل.س
                </h3>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 5. GENERAL SALES TABLE OR MONTHLY REPORT */}
      {activeTab === 'general' && generalView === 'monthly' ? (
        <div style={{ display: 'grid', gap: 10 }}>
          {months.map((m: MonthlyReport) => (
            <div key={m.month} className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-[10px] p-[20px] bg-[#111111] border border-[#222222] rounded-[12px]">
              <div>
                <div style={{ fontWeight: 900, color: '#d4af37', fontSize: 16 }}>{m.month}</div>
                <div style={{ color: '#888', fontSize: 13 }}>{m.count} عملية تجديد</div>
              </div>
              <div className="text-right sm:text-left w-full sm:w-auto">
                <div style={{ color: '#22c55e', fontWeight: 700, fontSize: 16 }}>{Number(m.total).toLocaleString('ar-SA')} ل.س</div>
                {Number(m.total_debt) > 0 && <div style={{ color: '#ef4444', fontSize: 12 }}>الديون المترتبة: {Number(m.total_debt).toLocaleString('ar-SA')} ل.س</div>}
              </div>
            </div>
          ))}
          {months.length === 0 && <p style={{ color: '#666', textAlign: 'center', padding: 40 }}>لا توجد مبيعات</p>}
        </div>
      ) : (
        /* STANDARD DETAILED SALES LOG TABLE */
        <div style={{ background: '#111111', borderRadius: 15, border: '1px solid #222222', overflowX: 'auto', width: '100%', boxShadow: '0 10px 45px rgba(0,0,0,0.6)' }}>
          <table className="data-table" style={{ fontSize: 13, minWidth: 750 }}>
            <thead>
              <tr style={{ background: '#1a1a1a' }}>
                <th>المشترك</th>
                <th>الباقة والسرعة</th>
                <th>سعر الباقة</th>
                <th>المبلغ المدفوع</th>
                <th>الديون/الذمم</th>
                <th>المحصّل بواسطة</th>
                <th>تاريخ التجديد</th>
              </tr>
            </thead>
            <tbody>
              {sales.map((s: Sale) => (
                <tr key={s.id} style={{ borderBottom: '1px solid #222222' }}>
                  <td style={{ color: '#d4af37', fontWeight: 600 }}>{s.subscriber_name || s.subscriber_username || '—'}</td>
                  <td>{s.plan_name || 'باقة مخصصة'}</td>
                  <td>{Number(s.plan_price || 0).toLocaleString('ar-SA')}</td>
                  <td style={{ color: '#22c55e', fontWeight: 700 }}>{Number(s.amount_paid).toLocaleString('ar-SA')}</td>
                  <td style={{ color: Number(s.remaining_debt) > 0 ? '#ef4444' : '#666', fontWeight: Number(s.remaining_debt) > 0 ? 700 : 400 }}>
                    {Number(s.remaining_debt || 0).toLocaleString('ar-SA')}
                  </td>
                  <td style={{ color: '#9ca3af' }}>{s.payer_name || '—'}</td>
                  <td style={{ color: '#6b7280', fontSize: 11 }}>{s.renewal_date ? new Date(s.renewal_date).toLocaleDateString('ar-SA') : '—'}</td>
                </tr>
              ))}
              {sales.length === 0 && (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', color: '#6b7280', padding: 50 }}>
                    {activeTab === 'agent' && !selectedAgentId && 'يرجى اختيار الوكيل لعرض التقرير الخاص به'}
                    {activeTab === 'subscriber' && !selectedSubId && 'يرجى اختيار المشترك لعرض سجل المدفوعات الخاص به'}
                    {sales.length === 0 && (selectedAgentId || selectedSubId || activeTab === 'general') && 'لا توجد مبيعات مسجلة مطابقة'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* 6. PRINT MODAL TEMPLATE */}
      {showPrintModal && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.85)',
          display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000, padding: 15
        }}>
          <div style={{
            background: '#111111', border: '1px solid #222222', borderRadius: 16, width: '100%',
            maxWidth: 800, maxHeight: '90vh', display: 'flex', flexDirection: 'column'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '15px 20px', borderBottom: '1px solid #222222' }} className="no-print">
              <h4 style={{ color: '#d4af37', margin: 0, fontSize: 15 }}>
                <i className="fas fa-file-pdf" /> معاينة كشف التقرير المالي للطباعة والتصدير
              </h4>
              <button onClick={() => setShowPrintModal(false)} style={{ background: 'transparent', border: 'none', color: '#9ca3af', fontSize: 18, cursor: 'pointer' }}>
                <i className="fas fa-times" />
              </button>
            </div>

            <div style={{ padding: '12px 20px', background: '#1a1a1a', borderBottom: '1px solid #222222', display: 'flex', justifySelf: 'flex-start' }} className="no-print">
              <button
                onClick={() => window.print()}
                className="btn-gold"
                style={{
                  padding: '8px 20px', border: 'none', borderRadius: 8,
                  fontWeight: 900, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6
                }}
              >
                <i className="fas fa-print" /> طباعة الآن أو حفظ كـ PDF
              </button>
            </div>

            {/* Printable Area */}
            <div id="printable-report" style={{ padding: 30, overflowY: 'auto', flex: 1, direction: 'rtl', color: '#000', background: '#fff' }}>
              {/* Report Header */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '3px double #000', paddingBottom: 15, marginBottom: 20 }}>
                <div>
                  <h2 style={{ margin: 0, color: '#000', fontSize: 22, fontWeight: 900 }}>شبكة غزلان نت</h2>
                  <span style={{ fontSize: 12, color: '#555' }}>خدمات تقارير مبيعات وتجديد الحسابات</span>
                </div>
                <div style={{ textAlign: 'left' }}>
                  <h3 style={{ margin: 0, color: '#000', fontSize: 16, fontWeight: 700 }}>
                    {printType === 'agent' ? 'تقرير حركة مبيعات وكيل' : 'كشف حساب واشتراكات مشترك'}
                  </h3>
                  <span style={{ fontSize: 11, color: '#555' }}>تاريخ كشف الحساب: {new Date().toLocaleDateString('ar-SA')}</span>
                </div>
              </div>

              {/* Entity info card */}
              {printType === 'agent' && selectedAgent && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, padding: 12, background: '#f3f4f6', borderRadius: 10, marginBottom: 20, fontSize: 13 }}>
                  <div><strong>اسم الوكيل:</strong> {selectedAgent.full_name}</div>
                  <div><strong>الحساب / اليوزر:</strong> @{selectedAgent.username}</div>
                  <div><strong>الرصيد المتاح:</strong> {Number(selectedAgent.wallet_balance).toLocaleString('ar-SA')} ل.س</div>
                  <div><strong>حد الائتمان (السحب الآجل):</strong> {Number(selectedAgent.credit_limit || 0).toLocaleString('ar-SA')} ل.س</div>
                  <div><strong>إجمالي المبيعات المحصلة عبره:</strong> {totalSales.toLocaleString('ar-SA')} ل.س</div>
                  <div><strong>الذمم المترتبة على عملائه:</strong> {totalDebt.toLocaleString('ar-SA')} ل.س</div>
                </div>
              )}

              {printType === 'subscriber' && selectedSub && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, padding: 12, background: '#f3f4f6', borderRadius: 10, marginBottom: 20, fontSize: 13 }}>
                  <div><strong>اسم المشترك:</strong> {selectedSub.fullname}</div>
                  <div><strong>الحساب / اليوزر:</strong> @{selectedSub.username}</div>
                  <div><strong>الباقة الحالية:</strong> {selectedSub.plan_name || 'مخصصة'}</div>
                  <div><strong>تاريخ انتهاء الباقة:</strong> {selectedSub.expiry_date ? new Date(selectedSub.expiry_date).toLocaleDateString('ar-SA') : '—'}</div>
                  <div><strong>نوع الاتصال:</strong> {selectedSub.connection_type || 'PPPoE'}</div>
                  <div><strong>الديون المترتبة على الحساب:</strong> {Number(selectedSub.remaining_debt || 0).toLocaleString('ar-SA')} ل.س</div>
                  <div><strong>إجمالي المبالغ المدفوعة منه:</strong> {totalSales.toLocaleString('ar-SA')} ل.س</div>
                </div>
              )}

              {/* Data Table */}
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11, border: '1px solid #ccc' }}>
                <thead>
                  <tr style={{ background: '#e5e7eb', borderBottom: '2px solid #000' }}>
                    <th style={{ border: '1px solid #ccc', padding: 8, textAlign: 'right' }}>التاريخ</th>
                    <th style={{ border: '1px solid #ccc', padding: 8, textAlign: 'right' }}>المشترك</th>
                    <th style={{ border: '1px solid #ccc', padding: 8, textAlign: 'right' }}>الباقة</th>
                    <th style={{ border: '1px solid #ccc', padding: 8, textAlign: 'right' }}>سعر الباقة</th>
                    <th style={{ border: '1px solid #ccc', padding: 8, textAlign: 'right' }}>المبلغ المدفوع</th>
                    <th style={{ border: '1px solid #ccc', padding: 8, textAlign: 'right' }}>المتبقي (ذمم)</th>
                    <th style={{ border: '1px solid #ccc', padding: 8, textAlign: 'right' }}>الدافع</th>
                  </tr>
                </thead>
                <tbody>
                  {sales.map(s => (
                    <tr key={s.id} style={{ borderBottom: '1px solid #eee' }}>
                      <td style={{ border: '1px solid #ccc', padding: 6 }}>{s.renewal_date ? new Date(s.renewal_date).toLocaleDateString('ar-SA') : '—'}</td>
                      <td style={{ border: '1px solid #ccc', padding: 6 }}>{s.subscriber_name || s.subscriber_username}</td>
                      <td style={{ border: '1px solid #ccc', padding: 6 }}>{s.plan_name || 'باقة مخصصة'}</td>
                      <td style={{ border: '1px solid #ccc', padding: 6 }}>{Number(s.plan_price || 0).toLocaleString('ar-SA')}</td>
                      <td style={{ border: '1px solid #ccc', padding: 6, fontWeight: 700, color: '#16a34a' }}>{Number(s.amount_paid).toLocaleString('ar-SA')}</td>
                      <td style={{ border: '1px solid #ccc', padding: 6, color: Number(s.remaining_debt) > 0 ? '#dc2626' : '#555' }}>
                        {Number(s.remaining_debt || 0).toLocaleString('ar-SA')}
                      </td>
                      <td style={{ border: '1px solid #ccc', padding: 6 }}>{s.payer_name || '—'}</td>
                    </tr>
                  ))}
                  {sales.length === 0 && (
                    <tr>
                      <td colSpan={7} style={{ border: '1px solid #ccc', padding: 20, textAlign: 'center', color: '#777' }}>
                        لا توجد بيانات حركة مبيعات مسجلة في كشف الحساب.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>

              {/* Signature section */}
              <div style={{ marginTop: 40, display: 'flex', justifyContent: 'space-between', fontSize: 12, borderTop: '1px dashed #aaa', paddingTop: 20 }}>
                <div>توقيع المدقق المالي: __________________</div>
                <div>توقيع وختم الإدارة العامة: __________________</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CSS Stylesheet for printing report support */}
      <style jsx global>{`
        @media print {
          body * {
            visibility: hidden !important;
          }
          #printable-report, #printable-report * {
            visibility: visible !important;
          }
          #printable-report {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            padding: 0 !important;
            margin: 0 !important;
            background: #fff !important;
            color: #000 !important;
            box-shadow: none !important;
            border: none !important;
          }
          .no-print {
            display: none !important;
          }
        }
      `}</style>

    </div>
  );
}
