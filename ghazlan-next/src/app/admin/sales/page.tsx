'use client';

import { useEffect, useState } from 'react';

export default function AdminSales() {
  const [view, setView] = useState('today');
  const [sales, setSales] = useState<any[]>([]);
  const [months, setMonths] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [totalDebt, setTotalDebt] = useState(0);

  const fetchSales = async (type: string) => {
    const res = await fetch(`/api/sales?type=${type}`);
    const data = await res.json();
    if (type === 'monthly') {
      setMonths(data.months || []);
      setSales([]);
    } else {
      setSales(data.sales || []);
      setTotal(data.total || 0);
      setTotalDebt(data.total_debt || 0);
    }
  };

  useEffect(() => { fetchSales(view); }, [view]);

  const exportCSV = async () => {
    const today = new Date().toISOString().split('T')[0];
    const res = await fetch(`/api/sales?type=export&date=${today}`);
    const data = await res.json();
    const rows = data.sales || [];
    if (rows.length === 0) { alert('لا توجد مبيعات اليوم'); return; }

    const csv = [
      'المشترك,اليوزر,المبلغ,الديون,التاريخ',
      ...rows.map((r: any) =>
        `"${r.subscriber_name || ''}","${r.subscriber_username || ''}",${r.amount_paid},${r.remaining_debt || 0},${r.renewal_date}`
      ),
    ].join('\n');

    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Ghazlan_Sales_${today}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      <div style={{ display: 'flex', gap: 10, marginBottom: 20, flexWrap: 'wrap' }}>
        {[
          { key: 'today', label: 'اليوم' },
          { key: 'month', label: 'هذا الشهر' },
          { key: 'monthly', label: 'تقارير شهرية' },
        ].map(btn => (
          <button
            key={btn.key}
            onClick={() => setView(btn.key)}
            style={{
              padding: '10px 25px', border: 'none', borderRadius: 20, cursor: 'pointer',
              background: view === btn.key ? '#d4af37' : '#222',
              color: view === btn.key ? '#000' : '#aaa',
              fontWeight: view === btn.key ? 900 : 600,
            }}
          >
            {btn.label}
          </button>
        ))}
        <button onClick={exportCSV} style={{ padding: '10px 25px', border: 'none', borderRadius: 20, cursor: 'pointer', background: '#065f46', color: '#fff', fontWeight: 700 }}>
          <i className="fas fa-file-export" /> تصدير CSV
        </button>
      </div>

      {view !== 'monthly' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-[15px] mb-[20px]">
          <div style={{ background: '#1a1a1a', borderRight: '5px solid #22c55e', padding: '15px 20px', borderRadius: 10 }}>
            <span style={{ color: '#888', fontSize: 13 }}>💵 الإجمالي</span>
            <h2 style={{ color: '#22c55e', margin: '5px 0 0' }}>
              {total.toLocaleString('ar-SA')} ل.س
            </h2>
          </div>
          <div style={{ background: '#1a1a1a', borderRight: '5px solid #f59e0b', padding: '15px 20px', borderRadius: 10 }}>
            <span style={{ color: '#888', fontSize: 13 }}>📋 الديون المتبقية</span>
            <h2 style={{ color: '#f59e0b', margin: '5px 0 0' }}>
              {totalDebt.toLocaleString('ar-SA')} ل.س
            </h2>
          </div>
        </div>
      )}

      {view === 'monthly' ? (
        <div style={{ display: 'grid', gap: 10 }}>
          {months.map((m: any) => (
            <div key={m.month} className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-[10px] p-[20px] bg-[#111] border border-[#222] rounded-[12px]">
              <div>
                <div style={{ fontWeight: 900, color: '#d4af37', fontSize: 16 }}>{m.month}</div>
                <div style={{ color: '#888', fontSize: 13 }}>{m.count} عملية</div>
              </div>
              <div className="text-right sm:text-left w-full sm:w-auto">
                <div style={{ color: '#22c55e', fontWeight: 700 }}>{Number(m.total).toLocaleString('ar-SA')} ل.س</div>
                {Number(m.total_debt) > 0 && <div style={{ color: '#f59e0b', fontSize: 12 }}>ديون: {Number(m.total_debt).toLocaleString('ar-SA')}</div>}
              </div>
            </div>
          ))}
          {months.length === 0 && <p style={{ color: '#666', textAlign: 'center', padding: 40 }}>لا توجد مبيعات</p>}
        </div>
      ) : (
        <div style={{ background: '#111', borderRadius: 15, border: '1px solid #333', overflowX: 'auto', width: '100%' }}>
          <table className="data-table" style={{ fontSize: 13, minWidth: 750 }}>
            <thead>
              <tr>
                <th>المشترك</th>
                <th>المبلغ</th>
                <th>المدفوع</th>
                <th>المتبقي</th>
                <th>الدافع</th>
                <th>التاريخ</th>
              </tr>
            </thead>
            <tbody>
              {sales.map((s: any) => (
                <tr key={s.id}>
                  <td style={{ color: '#d4af37' }}>{s.subscriber_name || s.subscriber_username || '—'}</td>
                  <td>{Number(s.plan_price || 0).toLocaleString('ar-SA')}</td>
                  <td style={{ color: '#22c55e', fontWeight: 700 }}>{Number(s.amount_paid).toLocaleString('ar-SA')}</td>
                  <td style={{ color: Number(s.remaining_debt) > 0 ? '#ef4444' : '#666' }}>
                    {Number(s.remaining_debt || 0).toLocaleString('ar-SA')}
                  </td>
                  <td style={{ color: '#888' }}>{s.payer_name || '—'}</td>
                  <td style={{ color: '#666', fontSize: 11 }}>{s.renewal_date ? new Date(s.renewal_date).toLocaleDateString('ar-SA') : '—'}</td>
                </tr>
              ))}
              {sales.length === 0 && (
                <tr><td colSpan={6} style={{ textAlign: 'center', color: '#666', padding: 40 }}>لا توجد مبيعات</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
