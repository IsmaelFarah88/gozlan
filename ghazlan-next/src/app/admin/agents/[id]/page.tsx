'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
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
  created_at: string;
}

interface PaymentRequest {
  id: number;
  subscriber_name: string;
  amount: number;
  status: string;
  bill_id?: number | null;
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
  notes?: string;
}

interface WalletTransaction {
  id: number;
  user_id: number;
  type: 'credit' | 'debit';
  amount: number;
  balance_before: number;
  balance_after: number;
  description: string;
  payment_method?: string;
  created_at: string;
  user_name?: string;
  target_name?: string;
}

export default function AgentProfileLedger() {
  const params = useParams();
  const router = useRouter();
  const agentId = Number(params.id);

  const [agent, setAgent] = useState<User | null>(null);
  const [transactions, setTransactions] = useState<WalletTransaction[]>([]);
  const [requests, setRequests] = useState<PaymentRequest[]>([]);
  const [bills, setBills] = useState<Bill[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState<'ledger' | 'requests' | 'bills'>('ledger');

  useEffect(() => {
    if (!agentId) return;

    const loadData = async () => {
      setLoading(true);
      try {
        // 1. Fetch Agent Profile
        const userRes = await fetch('/api/users?role=agent');
        if (!userRes.ok) throw new Error('فشل جلب بيانات الوكلاء');
        const userData = await userRes.json();
        const found = (userData.users || []).find((u: any) => u.id === agentId);
        if (!found) {
          setError('الوكيل المطلوب غير موجود في النظام');
          setLoading(false);
          return;
        }
        setAgent(found);

        // 2. Fetch all logs in parallel
        const [txRes, reqRes, billRes] = await Promise.all([
          fetch(`/api/wallet/transactions?user_id=${agentId}&limit=100`),
          fetch(`/api/payment-requests?agent_id=${agentId}`),
          fetch(`/api/bills?paid_by=${agentId}`),
        ]);

        const txData = await txRes.json();
        const reqData = await reqRes.json();
        const billData = await billRes.json();

        setTransactions(txData.transactions || []);
        setRequests(reqData.requests || []);
        setBills(billData.bills || []);
      } catch (err: any) {
        console.error(err);
        setError(err.message || 'حدث خطأ أثناء تحميل البيانات');
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [agentId]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] text-gray-400 gap-3">
        <i className="fas fa-circle-notch animate-spin text-3xl text-[#d4af37]" />
        <p className="text-sm font-bold">جاري تحميل كشف حساب الوكيل...</p>
      </div>
    );
  }

  if (error || !agent) {
    return (
      <div className="p-6 bg-red-950/20 border border-red-500/30 rounded-2xl text-center max-w-[500px] mx-auto my-10">
        <i className="fas fa-exclamation-triangle text-3xl text-red-500 mb-3" />
        <h3 className="text-lg font-bold text-red-400 mb-2">حدث خطأ</h3>
        <p className="text-sm text-gray-300 mb-4">{error || 'لم يتم العثور على الوكيل'}</p>
        <button onClick={() => router.push('/admin/agents')} className="btn-gold px-5 py-2 rounded-xl text-xs font-bold">
          العودة لإدارة الوكلاء
        </button>
      </div>
    );
  }

  // Calculations
  const totalDeposits = transactions.filter(t => t.type === 'credit').reduce((sum, t) => sum + Number(t.amount), 0);
  const totalWithdrawals = transactions.filter(t => t.type === 'debit').reduce((sum, t) => sum + Number(t.amount), 0);
  const totalInvoicesPaid = bills.filter(b => b.status === 'paid').reduce((sum, b) => sum + Number(b.amount_paid), 0);
  const estimatedCommission = totalInvoicesPaid * ((agent.commission_rate || 0) / 100);

  const getPaymentBadge = (method?: string) => {
    if (!method) return null;
    const styles: Record<string, { bg: string; color: string; text: string; icon: string }> = {
      cash: { bg: 'rgba(34,197,94,0.12)', color: '#22c55e', text: 'نقدي (كاش)', icon: 'fa-money-bill-wave' },
      debt: { bg: 'rgba(239,68,68,0.12)', color: '#ef4444', text: 'ذمم (دين)', icon: 'fa-file-invoice-dollar' },
      wallet: { bg: 'rgba(212,175,55,0.12)', color: '#d4af37', text: 'محفظة', icon: 'fa-wallet' },
      bank_transfer: { bg: 'rgba(59,130,246,0.12)', color: '#3b82f6', text: 'حوالة', icon: 'fa-university' },
    };
    const info = styles[method] || styles.cash;
    return (
      <span style={{
        padding: '2px 8px', borderRadius: 8, fontSize: 10, fontWeight: 700,
        background: info.bg, color: info.color, display: 'inline-flex', alignItems: 'center', gap: 4
      }}>
        <i className={`fas ${info.icon} text-[9px]`} /> {info.text}
      </span>
    );
  };

  return (
    <div className="space-y-6" style={{ fontFamily: 'Cairo, sans-serif' }}>
      {/* Navigation Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-[#222] pb-5">
        <div>
          <div className="flex items-center gap-2 text-xs text-gray-500 mb-1.5">
            <Link href="/admin" className="hover:text-[#d4af37] transition-colors">الرئيسية</Link>
            <i className="fas fa-chevron-left text-[8px]" />
            <Link href="/admin/agents" className="hover:text-[#d4af37] transition-colors">الوكلاء</Link>
            <i className="fas fa-chevron-left text-[8px]" />
            <span className="text-gray-300">{agent.full_name}</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-[#d4af37] flex items-center gap-3">
            <i className="fas fa-user-gear text-lg" />
            الملف الشخصي وكشف الحساب للوكيل
          </h2>
        </div>
        <div className="flex flex-wrap gap-2 w-full sm:w-auto">
          <a
            href={`/admin/agents/${agent.id}/print`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 px-4 py-2.5 bg-gradient-to-r from-[#16a34a] to-[#15803d] text-white font-bold rounded-xl text-xs shadow-md hover:brightness-110 transition-all w-full sm:w-auto text-center"
          >
            <i className="fas fa-print" /> طباعة كشف الحساب (PDF)
          </a>
          <Link
            href="/admin/agents"
            className="flex items-center justify-center gap-2 px-4 py-2.5 bg-[#222] border border-[#333] hover:border-gray-600 text-gray-300 font-bold rounded-xl text-xs transition-all w-full sm:w-auto text-center"
          >
            <i className="fas fa-arrow-right" /> العودة لإدارة الوكلاء
          </Link>
        </div>
      </div>

      {/* Main Profile Info Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {/* Wallet Balance */}
        <div className="bg-[#111] border border-[#d4af37]/20 rounded-2xl p-4 flex flex-col justify-between min-h-[100px] shadow-sm relative overflow-hidden">
          <div className="absolute top-0 right-0 w-24 h-24 bg-[#d4af37]/5 rounded-full blur-xl pointer-events-none" />
          <span className="text-xs text-gray-400 font-semibold">الرصيد المتاح</span>
          <h3 className="text-lg sm:text-xl font-black text-[#d4af37] mt-2 truncate">
            {agent.wallet_balance.toLocaleString('ar-SA')} <span className="text-xs">ل.س</span>
          </h3>
        </div>

        {/* Credit Limit */}
        <div className="bg-[#111] border border-blue-500/10 rounded-2xl p-4 flex flex-col justify-between min-h-[100px] shadow-sm relative overflow-hidden">
          <div className="absolute top-0 right-0 w-24 h-24 bg-blue-500/5 rounded-full blur-xl pointer-events-none" />
          <span className="text-xs text-gray-400 font-semibold">حد الائتمان المالي</span>
          <h3 className="text-lg sm:text-xl font-black text-blue-400 mt-2 truncate">
            {(agent.credit_limit || 0).toLocaleString('ar-SA')} <span className="text-xs">ل.س</span>
          </h3>
        </div>

        {/* Commission Rate */}
        <div className="bg-[#111] border border-green-500/10 rounded-2xl p-4 flex flex-col justify-between min-h-[100px] shadow-sm relative overflow-hidden">
          <div className="absolute top-0 right-0 w-24 h-24 bg-green-500/5 rounded-full blur-xl pointer-events-none" />
          <span className="text-xs text-gray-400 font-semibold">نسبة العمولة</span>
          <h3 className="text-lg sm:text-xl font-black text-green-400 mt-2">
            {agent.commission_rate || 0}%
          </h3>
        </div>

        {/* Account Status */}
        <div className="bg-[#111] border border-gray-800 rounded-2xl p-4 flex flex-col justify-between min-h-[100px] shadow-sm relative overflow-hidden">
          <span className="text-xs text-gray-400 font-semibold">حالة الحساب</span>
          <div className="mt-2 flex items-center gap-2">
            <span className={`w-2.5 h-2.5 rounded-full ${agent.is_active ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`} />
            <span className={`text-sm font-black ${agent.is_active ? 'text-green-500' : 'text-red-500'}`}>
              {agent.is_active ? 'نشط ومصرح' : 'موقف مؤقتاً'}
            </span>
          </div>
        </div>
      </div>

      {/* Financial Summaries cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Total Top-ups */}
        <div className="p-4 bg-[#0a0a0a] border border-[#222] rounded-xl flex items-center justify-between">
          <div>
            <span className="text-xs text-gray-500 block mb-1">إجمالي الإيداعات</span>
            <span className="text-base font-black text-emerald-400">{totalDeposits.toLocaleString('ar-SA')} ل.س</span>
          </div>
          <div className="w-10 h-10 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-400">
            <i className="fas fa-arrow-down" />
          </div>
        </div>

        {/* Total Spent */}
        <div className="p-4 bg-[#0a0a0a] border border-[#222] rounded-xl flex items-center justify-between">
          <div>
            <span className="text-xs text-gray-500 block mb-1">إجمالي مسحوبات المحفظة</span>
            <span className="text-base font-black text-rose-400">{totalWithdrawals.toLocaleString('ar-SA')} ل.س</span>
          </div>
          <div className="w-10 h-10 rounded-lg bg-rose-500/10 flex items-center justify-center text-rose-400">
            <i className="fas fa-arrow-up" />
          </div>
        </div>

        {/* Earned Commission */}
        <div className="p-4 bg-[#0a0a0a] border border-[#222] rounded-xl flex items-center justify-between">
          <div>
            <span className="text-xs text-gray-500 block mb-1">العمولة التقديرية للأرباح</span>
            <span className="text-base font-black text-[#d4af37]">{estimatedCommission.toLocaleString('ar-SA')} ل.س</span>
          </div>
          <div className="w-10 h-10 rounded-lg bg-[#d4af37]/10 flex items-center justify-center text-[#d4af37]">
            <i className="fas fa-crown" />
          </div>
        </div>
      </div>

      {/* Profile Extra Info Details */}
      <div className="p-5 bg-[#111] border border-[#222] rounded-2xl">
        <h3 className="text-sm font-bold text-gray-200 mb-3 border-b border-[#222] pb-2">تفاصيل الحساب</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div><span className="text-gray-500 block">اسم المستخدم:</span> <strong className="text-gray-300">@{agent.username}</strong></div>
          <div><span className="text-gray-500 block">رقم الهاتف للوكيل:</span> <strong className="text-gray-300">{agent.phone || '—'}</strong></div>
          <div><span className="text-gray-500 block">تاريخ الانضمام:</span> <strong className="text-gray-300">{new Date(agent.created_at).toLocaleDateString('ar-SA')}</strong></div>
        </div>
      </div>

      {/* Tabs and Data Tables */}
      <div className="bg-[#111] border border-[#222] rounded-2xl overflow-hidden">
        {/* Tabs */}
        <div className="flex border-b border-[#222] bg-[#0a0a0a] overflow-x-auto">
          {[
            { id: 'ledger', label: '📊 كشف حركة المحفظة', count: transactions.length },
            { id: 'requests', label: '💰 طلبات شحن المشتركين', count: requests.length },
            { id: 'bills', label: '📝 الفواتير المحصلة', count: bills.length },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-5 py-3 text-xs sm:text-sm font-bold whitespace-nowrap transition-all border-b-2 outline-none cursor-pointer flex items-center gap-2 ${
                activeTab === tab.id
                  ? 'border-[#d4af37] text-[#d4af37] bg-[#111]'
                  : 'border-transparent text-gray-500 hover:text-gray-300 hover:bg-[#111]/30'
              }`}
            >
              <span>{tab.label}</span>
              <span className="px-1.5 py-0.5 text-[9px] rounded-md bg-gray-900 text-gray-400 font-mono">
                {tab.count}
              </span>
            </button>
          ))}
        </div>

        {/* Tab Content */}
        <div className="p-5">
          {/* 1. Wallet Ledger Tab */}
          {activeTab === 'ledger' && (
            <div className="overflow-x-auto w-full">
              <table className="data-table" style={{ fontSize: 13, minWidth: 750 }}>
                <thead>
                  <tr>
                    <th>تاريخ الحركة</th>
                    <th>النوع</th>
                    <th>القيمة</th>
                    <th>الرصيد قبل</th>
                    <th>الرصيد بعد</th>
                    <th>البيان / الملاحظات</th>
                    <th>طريقة الشحن</th>
                    <th>المنفذ</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.map(tx => (
                    <tr key={tx.id}>
                      <td className="text-gray-500 font-mono text-xs">
                        {new Date(tx.created_at).toLocaleDateString('ar-SA')} {new Date(tx.created_at).toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' })}
                      </td>
                      <td>
                        <span className={`px-2 py-0.5 rounded-md text-[11px] font-bold ${
                          tx.type === 'credit'
                            ? 'bg-green-500/10 text-green-500'
                            : 'bg-rose-500/10 text-rose-500'
                        }`}>
                          {tx.type === 'credit' ? 'إيداع رصيد' : 'سحب / دفع'}
                        </span>
                      </td>
                      <td className={`font-black ${tx.type === 'credit' ? 'text-green-500' : 'text-rose-500'}`}>
                        {tx.type === 'credit' ? '+' : '-'}{Number(tx.amount).toLocaleString('ar-SA')}
                      </td>
                      <td className="text-gray-400 font-mono text-xs">{Number(tx.balance_before).toLocaleString('ar-SA')}</td>
                      <td className="text-gray-300 font-mono text-xs font-bold">{Number(tx.balance_after).toLocaleString('ar-SA')}</td>
                      <td className="text-gray-300 max-w-[200px] truncate" title={tx.description}>{tx.description}</td>
                      <td>{getPaymentBadge(tx.payment_method)}</td>
                      <td className="text-gray-400 text-xs">{tx.user_name || 'المدير'}</td>
                    </tr>
                  ))}
                  {transactions.length === 0 && (
                    <tr>
                      <td colSpan={8} className="text-center text-gray-600 py-8">لا توجد حركات مالية مسجلة في المحفظة بعد.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* 2. Payment Requests Tab */}
          {activeTab === 'requests' && (
            <div className="overflow-x-auto w-full">
              <table className="data-table" style={{ fontSize: 13, minWidth: 700 }}>
                <thead>
                  <tr>
                    <th>تاريخ الطلب</th>
                    <th>اسم المشترك المطلوبة له</th>
                    <th>القيمة</th>
                    <th>الحالة</th>
                    <th>رمز الفاتورة الناتجة</th>
                  </tr>
                </thead>
                <tbody>
                  {requests.map(req => (
                    <tr key={req.id}>
                      <td className="text-gray-500 font-mono text-xs">
                        {new Date(req.created_at).toLocaleDateString('ar-SA')} {new Date(req.created_at).toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' })}
                      </td>
                      <td className="font-bold text-gray-200">{req.subscriber_name}</td>
                      <td className="font-black text-[#d4af37]">{Number(req.amount).toLocaleString('ar-SA')} ل.س</td>
                      <td>
                        <span className={`px-2 py-0.5 rounded-md text-[11px] font-bold ${
                          req.status === 'approved'
                            ? 'bg-green-500/15 text-green-500'
                            : req.status === 'rejected'
                            ? 'bg-red-500/15 text-red-500'
                            : 'bg-[#d4af37]/15 text-[#d4af37]'
                        }`}>
                          {req.status === 'pending' ? 'معلق' : req.status === 'approved' ? 'مقبول ومسدد' : 'مرفوض'}
                        </span>
                      </td>
                      <td className="font-mono text-gray-400 text-xs">
                        {req.bill_id ? `#INV-${req.bill_id}` : '—'}
                      </td>
                    </tr>
                  ))}
                  {requests.length === 0 && (
                    <tr>
                      <td colSpan={5} className="text-center text-gray-600 py-8">لم يتم تقديم أي طلبات دفع من قبل الوكيل بعد.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* 3. Paid Invoices Tab */}
          {activeTab === 'bills' && (
            <div className="overflow-x-auto w-full">
              <table className="data-table" style={{ fontSize: 13, minWidth: 750 }}>
                <thead>
                  <tr>
                    <th>تاريخ التحصيل</th>
                    <th>اسم المشترك</th>
                    <th>المبلغ المحصل</th>
                    <th>طريقة السداد</th>
                    <th>الحالة</th>
                    <th>ملاحظات الدفع</th>
                  </tr>
                </thead>
                <tbody>
                  {bills.map(bill => (
                    <tr key={bill.id}>
                      <td className="text-gray-500 font-mono text-xs">
                        {bill.paid_at ? (
                          <>
                            {new Date(bill.paid_at).toLocaleDateString('ar-SA')} {new Date(bill.paid_at).toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' })}
                          </>
                        ) : '—'}
                      </td>
                      <td className="font-bold text-[#d4af37]">{bill.subscriber_name}</td>
                      <td className="font-black text-white">{Number(bill.amount_paid).toLocaleString('ar-SA')} ل.س</td>
                      <td>{getPaymentBadge(bill.paid_from)}</td>
                      <td>
                        <span className={`px-2 py-0.5 rounded-md text-[11px] font-bold ${
                          bill.status === 'paid' ? 'bg-green-500/15 text-green-500' : 'bg-gray-800 text-gray-500'
                        }`}>
                          {bill.status === 'paid' ? 'مسددة' : 'ملغاة'}
                        </span>
                      </td>
                      <td className="text-gray-400 text-xs max-w-[200px] truncate" title={bill.notes}>{bill.notes || '—'}</td>
                    </tr>
                  ))}
                  {bills.length === 0 && (
                    <tr>
                      <td colSpan={6} className="text-center text-gray-600 py-8">لا توجد فواتير تم تحصيلها بواسطة هذا الوكيل بعد.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
