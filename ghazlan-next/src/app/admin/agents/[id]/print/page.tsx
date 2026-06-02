'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';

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
  created_at: string;
}

interface PaymentRequest {
  id: number;
  subscriber_name: string;
  amount: number;
  status: string;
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

interface PrintItem {
  id: string;
  date: string;
  type: string;
  details: string;
  amount: number;
  status: string;
}

export default function AgentPrintLedger() {
  const params = useParams();
  const agentId = Number(params.id);

  const [agent, setAgent] = useState<User | null>(null);
  const [items, setItems] = useState<PrintItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!agentId) return;

    const loadData = async () => {
      try {
        // Fetch agent profile
        const userRes = await fetch('/api/users?role=agent');
        if (!userRes.ok) throw new Error('فشل جلب ملفات المستخدمين');
        const userData = await userRes.ok ? await userRes.json() : { users: [] };
        const found = (userData.users || []).find((u: any) => u.id === agentId);
        if (!found) {
          setError('الوكيل غير موجود');
          setLoading(false);
          return;
        }
        setAgent(found);

        // Fetch payment requests & bills
        const [reqRes, billRes] = await Promise.all([
          fetch(`/api/payment-requests?agent_id=${agentId}`),
          fetch(`/api/bills?paid_by=${agentId}`),
        ]);

        const reqData = await reqRes.json();
        const billData = await billRes.json();

        const requests: PaymentRequest[] = reqData.requests || [];
        const bills: Bill[] = billData.bills || [];

        // Consolidate into chronological items
        const printItems: PrintItem[] = [];

        // 1. Payment Requests
        requests.forEach(r => {
          printItems.push({
            id: `REQ-${r.id}`,
            date: r.created_at,
            type: 'طلب شحن رصيد',
            details: `شحن حساب لوكيل للمشترك: ${r.subscriber_name || '—'}`,
            amount: Number(r.amount),
            status: r.status === 'approved' ? 'مقبول' : r.status === 'rejected' ? 'مرفوض' : 'معلق',
          });
        });

        // 2. Bills
        bills.forEach(b => {
          printItems.push({
            id: `INV-${b.id}`,
            date: b.paid_at || b.paid_at || '',
            type: 'تحصيل فاتورة',
            details: `تحصيل فاتورة مشترك: ${b.subscriber_name} (طريقة الدفع: ${b.paid_from === 'wallet' ? 'محفظة' : b.paid_from === 'debt' ? 'دين' : 'كاش'})`,
            amount: Number(b.amount_paid),
            status: b.status === 'paid' ? 'مدفوع' : 'ملغي',
          });
        });

        // Sort by date descending
        printItems.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
        setItems(printItems);
        setLoading(false);
      } catch (err: any) {
        console.error(err);
        setError(err.message || 'حدث خطأ غير متوقع');
        setLoading(false);
      }
    };

    loadData();
  }, [agentId]);

  // Trigger print once loading finishes and data exists
  useEffect(() => {
    if (!loading && agent && items.length >= 0) {
      const timer = setTimeout(() => {
        window.print();
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [loading, agent, items]);

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', background: '#fff', color: '#000', fontFamily: 'Cairo, sans-serif' }}>
        <h3>جاري تجهيز كشف الحساب للطباعة...</h3>
      </div>
    );
  }

  if (error || !agent) {
    return (
      <div style={{ padding: 40, textAlign: 'center', background: '#fff', color: 'red', fontFamily: 'Cairo, sans-serif' }}>
        <h2>خطأ: {error || 'لم يتم العثور على بيانات الوكيل'}</h2>
        <button onClick={() => window.close()} style={{ padding: '8px 20px', cursor: 'pointer', marginTop: 20 }}>إغلاق النافذة</button>
      </div>
    );
  }

  const totalPayments = items.filter(i => i.type === 'تحصيل فاتورة' && i.status === 'مدفوع').reduce((sum, item) => sum + item.amount, 0);
  const totalApprovedReqs = items.filter(i => i.type === 'طلب شحن رصيد' && i.status === 'مقبول').reduce((sum, item) => sum + item.amount, 0);

  return (
    <div style={{
      background: '#fff', color: '#000', minHeight: '100vh', padding: '20px 40px',
      direction: 'rtl', fontFamily: 'Cairo, sans-serif', fontSize: 13
    }}>
      {/* CSS injection for print layouts */}
      <style dangerouslySetInnerHTML={{ __html: `
        @media print {
          body {
            background: #white !important;
            color: #000 !important;
            padding: 0 !important;
            margin: 0 !important;
          }
          .no-print {
            display: none !important;
          }
          .print-container {
            border: none !important;
            box-shadow: none !important;
            padding: 0 !important;
          }
          thead {
            display: table-header-group;
          }
          tr {
            page-break-inside: avoid;
          }
        }
        table {
          width: 100%;
          border-collapse: collapse;
          margin-top: 15px;
        }
        th, td {
          border: 1px solid #ddd;
          padding: 8px;
          text-align: right;
        }
        th {
          background-color: #f5f5f5 !important;
          color: #000;
          font-weight: bold;
        }
        .header-section {
          display: flex;
          justify-content: space-between;
          align-items: center;
          border-bottom: 3px double #d4af37;
          padding-bottom: 15px;
          margin-bottom: 20px;
        }
        .stats-grid {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 15px;
          margin-bottom: 25px;
        }
        @media (min-width: 768px) {
          .stats-grid {
            grid-template-columns: repeat(4, 1fr);
          }
        }
        .stats-card {
          border: 1px solid #ccc;
          border-radius: 8px;
          padding: 12px;
          background: #fbfbfb;
        }
      `}} />

      <div className="no-print" style={{ display: 'flex', gap: 10, background: '#f5f5f5', padding: 15, borderRadius: 10, marginBottom: 20, alignItems: 'center' }}>
        <button onClick={() => window.print()} style={{ background: '#16a34a', color: '#fff', border: 'none', borderRadius: 8, padding: '10px 20px', cursor: 'pointer', fontWeight: 'bold' }}>
          <i className="fas fa-print" style={{ marginLeft: 6 }} /> طباعة الآن / حفظ كـ PDF
        </button>
        <button onClick={() => window.close()} style={{ background: '#666', color: '#fff', border: 'none', borderRadius: 8, padding: '10px 20px', cursor: 'pointer', fontWeight: 'bold' }}>
          إلغاء وإغلاق
        </button>
        <div style={{ marginRight: 'auto', fontSize: 11, color: '#666' }}>
          سيتم فتح نافذة الطباعة تلقائياً. يمكنك اختيار "حفظ بتنسيق PDF" لحفظ التقرير.
        </div>
      </div>

      <div className="print-container">
        {/* Invoice Corporate Header */}
        <div className="header-section">
          <div>
            <h1 style={{ margin: 0, color: '#c5a059', fontSize: 24, fontWeight: 900 }}>شبكة غزلان نت</h1>
            <p style={{ margin: '5px 0 0 0', color: '#666', fontSize: 13 }}>تواصلنا الذهبي... شبكتك القوية</p>
          </div>
          <div style={{ textAlign: 'left' }}>
            <h2 style={{ margin: 0, fontSize: 16 }}>كشف حساب الوكيل المالي</h2>
            <p style={{ margin: '5px 0 0 0', color: '#888', fontSize: 11 }}>تاريخ الاستخراج: {new Date().toLocaleDateString('ar-SA')} | {new Date().toLocaleTimeString('ar-SA')}</p>
          </div>
        </div>

        {/* Profile Details */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-[20px] mb-[20px]" style={{ background: '#fbfbfb', border: '1px solid #eee', padding: 15, borderRadius: 8 }}>
          <div>
            <h3 style={{ margin: '0 0 10px 0', fontSize: 14, borderBottom: '1px solid #ddd', paddingBottom: 5, color: '#c5a059' }}>بيانات الوكيل</h3>
            <div>الاسم الكامل: <strong>{agent.full_name}</strong></div>
            <div>اسم المستخدم: <span>@{agent.username}</span></div>
            <div>رقم الهاتف: <span>{agent.phone || '—'}</span></div>
          </div>
          <div>
            <h3 style={{ margin: '0 0 10px 0', fontSize: 14, borderBottom: '1px solid #ddd', paddingBottom: 5, color: '#c5a059' }}>ملخص المحفظة والاعتماد</h3>
            <div>الرصيد الحالي: <strong>{agent.wallet_balance.toLocaleString('ar-SA')} ل.س</strong></div>
            {agent.credit_limit ? <div>حد الائتمان المتاح: <span>{Number(agent.credit_limit).toLocaleString('ar-SA')} ل.س</span></div> : null}
            {agent.commission_rate ? <div>نسبة عمولة الوكيل: <span>{agent.commission_rate}%</span></div> : null}
          </div>
        </div>

        {/* Statistics Cards */}
        <div className="stats-grid">
          <div className="stats-card">
            <div style={{ color: '#666', fontSize: 11 }}>الرصيد المتاح حالياً</div>
            <div style={{ fontSize: 16, fontWeight: 'bold', marginTop: 5, color: '#22c55e' }}>{agent.wallet_balance.toLocaleString('ar-SA')} ل.س</div>
          </div>
          <div className="stats-card">
            <div style={{ color: '#666', fontSize: 11 }}>إجمالي تحصيل الفواتير</div>
            <div style={{ fontSize: 16, fontWeight: 'bold', marginTop: 5, color: '#1e3a8a' }}>{totalPayments.toLocaleString('ar-SA')} ل.س</div>
          </div>
          <div className="stats-card">
            <div style={{ color: '#666', fontSize: 11 }}>إجمالي شحن الإيداعات (المقبولة)</div>
            <div style={{ fontSize: 16, fontWeight: 'bold', marginTop: 5, color: '#c5a059' }}>{totalApprovedReqs.toLocaleString('ar-SA')} ل.س</div>
          </div>
          <div className="stats-card">
            <div style={{ color: '#666', fontSize: 11 }}>إجمالي الحركات في الكشف</div>
            <div style={{ fontSize: 16, fontWeight: 'bold', marginTop: 5 }}>{items.length} حركة مالية</div>
          </div>
        </div>

        {/* Transactions Table */}
        <h3 style={{ margin: '20px 0 10px 0', borderBottom: '1px solid #ccc', paddingBottom: 5, color: '#444' }}>سجل المعاملات والعمليات التفصيلية</h3>
        <table>
          <thead>
            <tr>
              <th style={{ width: '12%' }}>الرمز</th>
              <th style={{ width: '15%' }}>التاريخ</th>
              <th style={{ width: '15%' }}>العملية</th>
              <th>التفاصيل والملاحظات</th>
              <th style={{ width: '15%' }}>المبلغ</th>
              <th style={{ width: '12%' }}>الحالة</th>
            </tr>
          </thead>
          <tbody>
            {items.map(item => (
              <tr key={item.id}>
                <td style={{ color: '#666', fontSize: 11, fontFamily: 'monospace' }}>{item.id}</td>
                <td style={{ fontSize: 11 }}>
                  {new Date(item.date).toLocaleDateString('ar-SA')} {new Date(item.date).toLocaleTimeString('ar-SA', { hour12: false, hour: '2-digit', minute: '2-digit' })}
                </td>
                <td style={{ fontWeight: 'bold' }}>{item.type}</td>
                <td style={{ color: '#333' }}>{item.details}</td>
                <td style={{ fontWeight: 'bold', color: item.type === 'تحصيل فاتورة' ? '#16a34a' : '#c5a059' }}>
                  {item.amount.toLocaleString('ar-SA')} ل.س
                </td>
                <td style={{
                  fontWeight: 'bold',
                  color: item.status === 'مقبول' || item.status === 'مدفوع' ? 'green' : item.status === 'مرفوض' || item.status === 'ملغي' ? 'red' : 'orange'
                }}>
                  {item.status}
                </td>
              </tr>
            ))}
            {items.length === 0 && (
              <tr>
                <td colSpan={6} style={{ textAlign: 'center', color: '#666', padding: 25 }}>لا توجد عمليات مسجلة في هذا الكشف.</td>
              </tr>
            )}
          </tbody>
        </table>

        {/* Signature Area */}
        <div style={{ marginTop: 60, display: 'flex', justifyContent: 'space-between', padding: '0 40px' }}>
          <div style={{ textAlign: 'center' }}>
            <p style={{ margin: 0 }}>توقيع / ختم الوكيل</p>
            <div style={{ width: 150, borderBottom: '1px dashed #666', marginTop: 40 }} />
          </div>
          <div style={{ textAlign: 'center' }}>
            <p style={{ margin: 0 }}>توقيع المدير المسؤول</p>
            <div style={{ width: 150, borderBottom: '1px dashed #666', marginTop: 40 }} />
          </div>
        </div>
      </div>
    </div>
  );
}
