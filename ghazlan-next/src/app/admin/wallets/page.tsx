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
  commission_rate?: number;
  is_active?: number;
}

interface Transaction {
  id: number;
  user_id: number;
  type: string;
  amount: number;
  description: string;
  payment_method?: string;
  created_at: string;
  user_name: string;
  target_name: string;
}

export default function AdminWallets() {
  const [users, setUsers] = useState<User[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [selectedUser, setSelectedUser] = useState<number | null>(null);
  const [amount, setAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [description, setDescription] = useState('');
  const [message, setMessage] = useState('');
  
  // Banking stats from API
  const [subscribersDebt, setSubscribersDebt] = useState(0);
  
  // Tab control: 'deposit' | 'withdraw' | 'credit_limit'
  const [activeTab, setActiveTab] = useState<'deposit' | 'withdraw' | 'credit_limit'>('deposit');
  const [creditLimit, setCreditLimit] = useState('');

  // Filtering and searching states for users and ledger
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [ledgerTypeFilter, setLedgerTypeFilter] = useState<string>('all');
  const [ledgerMethodFilter, setLedgerMethodFilter] = useState<string>('all');
  
  // Modal Statement
  const [showStatement, setShowStatement] = useState(false);
  const [statementUserId, setStatementUserId] = useState<number | null>(null);

  const fetchUsers = async () => {
    const res = await fetch('/api/users');
    const data = await res.json();
    setUsers(data.users || []);
  };

  const fetchTransactions = async () => {
    const res = await fetch('/api/wallet/transactions?limit=100');
    const data = await res.json();
    setTransactions(data.transactions || []);
  };

  const fetchFinancialSummary = async () => {
    const res = await fetch('/api/admin/financial-summary');
    if (res.ok) {
      const data = await res.json();
      setSubscribersDebt(data.total_subscribers_debt || 0);
    }
  };

  useEffect(() => {
    fetchUsers();
    fetchTransactions();
    fetchFinancialSummary();
  }, []);

  // Compute filtered users list for select dropdown
  const allowedRoles = ['employee', 'agent', 'subscriber'];
  const filteredUsers = users
    .filter(u => allowedRoles.includes(u.role))
    .filter(u => {
      if (roleFilter !== 'all' && u.role !== roleFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchName = (u.full_name || '').toLowerCase().includes(q);
        const matchUser = (u.username || '').toLowerCase().includes(q);
        return matchName || matchUser;
      }
      return true;
    });

  // Financial Summary Cards calculations
  const adminUser = users.find(u => u.role === 'admin');
  const adminBalance = adminUser ? Number(adminUser.wallet_balance || 0) : 0;
  
  const circulatingLiquidity = users
    .filter(u => allowedRoles.includes(u.role) && Number(u.wallet_balance) > 0)
    .reduce((sum, u) => sum + Number(u.wallet_balance), 0);

  const agentsDebt = users
    .filter(u => allowedRoles.includes(u.role) && Number(u.wallet_balance) < 0)
    .reduce((sum, u) => sum + Math.abs(Number(u.wallet_balance)), 0);

  const totalVaultValue = adminBalance + circulatingLiquidity - agentsDebt;

  const handleBankOperation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser) return;

    if (activeTab === 'credit_limit') {
      // Update Agent credit limit
      const targetUser = users.find(u => u.id === selectedUser);
      if (!targetUser) return;

      const res = await fetch('/api/users', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: selectedUser,
          full_name: targetUser.full_name,
          phone: targetUser.phone,
          credit_limit: parseFloat(creditLimit) || 0,
          commission_rate: targetUser.commission_rate || 0,
          is_active: targetUser.is_active !== undefined ? targetUser.is_active : 1,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setMessage(`âœ… ØªÙ… ØªØ­Ø¯ÙŠØ« Ø­Ø¯ Ø§Ù„Ø§Ø¦ØªÙ…Ø§Ù† Ù„Ù„ÙˆÙƒÙŠÙ„ Ø¨Ù†Ø¬Ø§Ø­ Ø¥Ù„Ù‰: ${(parseFloat(creditLimit) || 0).toLocaleString('ar-SA')} Ù„.Ø³`);
        setCreditLimit('');
        fetchUsers();
      } else {
        setMessage(`âŒ ${data.error}`);
      }
      return;
    }

    // Handle Deposit (credit) / Withdraw (debit)
    if (!amount) return;
    const res = await fetch('/api/wallet/transfer', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        user_id: selectedUser,
        amount: parseFloat(amount),
        payment_method: paymentMethod,
        description: description,
        action: activeTab,
      }),
    });
    const data = await res.json();
    if (data.success) {
      const typeText = activeTab === 'deposit' ? 'Ø¥ÙŠØ¯Ø§Ø¹ Ø§Ù„Ø´Ø­Ù†' : 'Ø§Ù„Ø³Ø­Ø¨ ÙˆØ§Ù„ØªØ³ÙˆÙŠØ©';
      setMessage(`âœ… ØªÙ… ${typeText} Ø¨Ù†Ø¬Ø§Ø­. Ø§Ù„Ø±ØµÙŠØ¯ Ø§Ù„Ø¬Ø¯ÙŠØ¯ Ù„Ù„Ù…Ø³ØªÙ„Ù…: ${data.new_balance.toLocaleString('ar-SA')} Ù„.Ø³`);
      setAmount('');
      setDescription('');
      setPaymentMethod('cash');
      fetchUsers();
      fetchTransactions();
    } else {
      setMessage(`âŒ ${data.error}`);
    }
  };

  // Filter transaction ledger dynamically
  const filteredTransactions = transactions.filter(tx => {
    if (statementUserId && tx.user_id !== statementUserId) return false;
    if (ledgerTypeFilter !== 'all' && tx.type !== ledgerTypeFilter) return false;
    if (ledgerMethodFilter !== 'all' && tx.payment_method !== ledgerMethodFilter) return false;
    return true;
  });

  const getPaymentBadge = (method?: string) => {
    if (!method) return null;
    const styles: Record<string, { bg: string; color: string; text: string; icon: string }> = {
      cash: { bg: 'rgba(34,197,94,0.12)', color: '#22c55e', text: 'كاش', icon: 'fa-money-bill-wave' },
      debt: { bg: 'rgba(239,68,68,0.12)', color: '#ef4444', text: 'ذمم', icon: 'fa-file-invoice-dollar' },
      bank_transfer: { bg: 'rgba(59,130,246,0.12)', color: '#3b82f6', text: 'بنك', icon: 'fa-university' },
    };
    const info = styles[method] || styles.cash;
    return (
      <span style={{
        padding: '2px 8px', borderRadius: 8, fontSize: 11, fontWeight: 700,
        background: info.bg, color: info.color, display: 'inline-flex', alignItems: 'center', gap: 4
      }}>
        <i className={`fas ${info.icon}`} /> {info.text}
      </span>
    );
  };

  const selectedStatementUser = users.find(u => u.id === statementUserId);

  return (
    <div>
      {/* 1. Banking Statistics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-[15px] mb-[25px]">
        <div style={{ background: 'rgba(212, 175, 55, 0.05)', border: '1px solid rgba(212, 175, 55, 0.25)', backdropFilter: 'blur(5px)', padding: 18, borderRadius: 16, boxShadow: '0 8px 32px rgba(0,0,0,0.5)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ color: '#aaa', fontSize: 13, fontWeight: 700 }}>🏛️ الخزنة المركزية (المدير)</span>
            <i className="fas fa-vault" style={{ color: '#d4af37', fontSize: 18 }} />
          </div>
          <h2 style={{ color: '#d4af37', margin: '8px 0 0 0', fontSize: 22, fontWeight: 900 }}>{adminBalance.toLocaleString('ar-SA')} <span style={{ fontSize: 12 }}>ل.س</span></h2>
        </div>

        <div style={{ background: 'rgba(34, 197, 94, 0.04)', border: '1px solid rgba(34, 197, 94, 0.2)', backdropFilter: 'blur(5px)', padding: 18, borderRadius: 16, boxShadow: '0 8px 32px rgba(0,0,0,0.5)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ color: '#aaa', fontSize: 13, fontWeight: 700 }}>💸 السيولة الموزعة (أرصدة)</span>
            <i className="fas fa-hand-holding-dollar" style={{ color: '#22c55e', fontSize: 18 }} />
          </div>
          <h2 style={{ color: '#22c55e', margin: '8px 0 0 0', fontSize: 22, fontWeight: 900 }}>{circulatingLiquidity.toLocaleString('ar-SA')} <span style={{ fontSize: 12 }}>ل.س</span></h2>
        </div>

        <div style={{ background: 'rgba(239, 68, 68, 0.04)', border: '1px solid rgba(239, 68, 68, 0.2)', backdropFilter: 'blur(5px)', padding: 18, borderRadius: 16, boxShadow: '0 8px 32px rgba(0,0,0,0.5)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ color: '#aaa', fontSize: 13, fontWeight: 700 }}>📝 ديون الوكلاء المترتبة</span>
            <i className="fas fa-file-invoice-dollar" style={{ color: '#ef4444', fontSize: 18 }} />
          </div>
          <h2 style={{ color: '#ef4444', margin: '8px 0 0 0', fontSize: 22, fontWeight: 900 }}>{agentsDebt.toLocaleString('ar-SA')} <span style={{ fontSize: 12 }}>ل.س</span></h2>
        </div>

        <div style={{ background: 'rgba(245, 158, 11, 0.04)', border: '1px solid rgba(245, 158, 11, 0.2)', backdropFilter: 'blur(5px)', padding: 18, borderRadius: 16, boxShadow: '0 8px 32px rgba(0,0,0,0.5)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ color: '#aaa', fontSize: 13, fontWeight: 700 }}>⚠️ ذمم المشتركين المعلقة</span>
            <i className="fas fa-user-minus" style={{ color: '#f59e0b', fontSize: 18 }} />
          </div>
          <h2 style={{ color: '#f59e0b', margin: '8px 0 0 0', fontSize: 22, fontWeight: 900 }}>{subscribersDebt.toLocaleString('ar-SA')} <span style={{ fontSize: 12 }}>ل.س</span></h2>
        </div>
      </div>

      {/* 2. Operations & Ledger Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-[20px]">
        
        {/* Left Column: Bank Operations (Col 5) */}
        <div className="lg:col-span-5" style={{ background: '#111111', border: '1px solid #222222', borderRadius: 18, padding: 20, boxShadow: '0 10px 45px rgba(0,0,0,0.6)' }}>
          
          {/* Tab Selector */}
          <div style={{ display: 'flex', background: '#1a1a1a', borderRadius: 12, padding: 4, marginBottom: 20, border: '1px solid #222222' }}>
            {[
              { key: 'deposit', label: '📥 إيداع / شحن', color: '#22c55e' },
              { key: 'withdraw', label: '📤 سحب / تسوية', color: '#ef4444' },
              { key: 'credit_limit', label: '🛡️ ائتمان الوكيل', color: '#d4af37' }
            ].map(tab => (
              <button
                key={tab.key}
                onClick={() => {
                  setActiveTab(tab.key as any);
                  setMessage('');
                }}
                style={{
                  flex: 1,
                  padding: '10px 5px',
                  borderRadius: 10,
                  border: 'none',
                  cursor: 'pointer',
                  fontSize: 12,
                  fontWeight: 700,
                  background: activeTab === tab.key ? 'rgba(255,255,255,0.05)' : 'transparent',
                  color: activeTab === tab.key ? tab.color : '#9ca3af',
                  transition: 'all 0.3s ease'
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <form onSubmit={handleBankOperation}>
            {message && (
              <div style={{ padding: 12, marginBottom: 15, borderRadius: 8, fontSize: 12, background: message.includes('✅') ? 'rgba(34,197,94,0.1)' : 'rgba(239,68,68,0.1)', color: message.includes('✅') ? '#22c55e' : '#ef4444', border: '1px solid currentColor' }}>
                {message}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-[10px] mb-[12px]">
              <div>
                <label style={{ color: '#888', fontSize: 11, display: 'block', marginBottom: 4 }}>الفئة المستهدفة</label>
                <select 
                  className="input-field" 
                  value={roleFilter} 
                  onChange={e => {
                    setRoleFilter(e.target.value);
                    setSelectedUser(null);
                  }}
                >
                  <option value="all">كل الفئات</option>
                  <option value="agent">الوكلاء فقط</option>
                  <option value="subscriber">المشتركون فقط</option>
                  <option value="employee">الموظفون فقط</option>
                </select>
              </div>
              <div>
                <label style={{ color: '#888', fontSize: 11, display: 'block', marginBottom: 4 }}>البحث عن الحساب</label>
                <input 
                  className="input-field" 
                  placeholder="ابحث بالاسم أو المعرف..." 
                  value={searchQuery} 
                  onChange={e => {
                    setSearchQuery(e.target.value);
                    setSelectedUser(null);
                  }} 
                />
              </div>
            </div>
 
            {/* Select Target User */}
            <div style={{ marginBottom: 15 }}>
              <label style={{ color: '#888', fontSize: 11, display: 'block', marginBottom: 4 }}>الحساب البنكي المستهدف ({filteredUsers.length} متاح)</label>
              <select 
                className="input-field" 
                value={selectedUser || ''} 
                onChange={e => setSelectedUser(parseInt(e.target.value))} 
                required
                style={{ background: '#0b0f19', border: '1px solid #1f2937' }}
              >
                <option value="">-- اختر المستخدم --</option>
                {filteredUsers.map(u => (
                  <option key={u.id} value={u.id}>{u.full_name} (@{u.username})</option>
                ))}
              </select>
            </div>
 
            {activeTab !== 'credit_limit' ? (
              <>
                {/* Amount */}
                <div style={{ marginBottom: 12 }}>
                  <label style={{ color: '#888', fontSize: 11, display: 'block', marginBottom: 4 }}>قيمة المعاملة المالية (ل.س)</label>
                  <input 
                    className="input-field" 
                    type="number" 
                    placeholder="مثال: 50000" 
                    value={amount} 
                    onChange={e => setAmount(e.target.value)} 
                    required 
                  />
                </div>
 
                {/* Method */}
                <div style={{ marginBottom: 12 }}>
                  <label style={{ color: '#888', fontSize: 11, display: 'block', marginBottom: 4 }}>طريقة القبض / التسوية</label>
                  <select 
                    className="input-field" 
                    value={paymentMethod} 
                    onChange={e => setPaymentMethod(e.target.value)} 
                    required
                  >
                    <option value="cash">💵 دفع نقدي (كاش مستلم/مسلم)</option>
                    <option value="bank_transfer">🏦 حوالة بنكية / محفظة إلكترونية</option>
                    <option value="debt">{activeTab === 'deposit' ? '📝 ذمم (تسجيل كدين على الوكيل)' : '📝 تسوية دين (خصم ذمم)'}</option>
                  </select>
                </div>
 
                {/* Notes */}
                <div style={{ marginBottom: 18 }}>
                  <label style={{ color: '#888', fontSize: 11, display: 'block', marginBottom: 4 }}>تفاصيل المعاملة (اختياري)</label>
                  <input 
                    className="input-field" 
                    placeholder="اكتب بياناً مختصراً لهذه المعاملة..." 
                    value={description} 
                    onChange={e => setDescription(e.target.value)} 
                  />
                </div>
              </>
            ) : (
              // Credit Limit Input
              <div style={{ marginBottom: 20 }}>
                <label style={{ color: '#888', fontSize: 11, display: 'block', marginBottom: 4 }}>الحد الأقصى للسحب الآجل (ل.س)</label>
                <input 
                  className="input-field" 
                  type="number" 
                  placeholder="أدخل الحد الأقصى للديون، مثال: 150000" 
                  value={creditLimit} 
                  onChange={e => setCreditLimit(e.target.value)} 
                  required 
                />
              </div>
            )}
 
            <button 
              type="submit" 
              className="btn-gold" 
              style={{
                width: '100%', padding: '12px', border: 'none', borderRadius: 12, cursor: 'pointer', fontWeight: 800,
                background: activeTab === 'deposit' ? '#22c55e' : activeTab === 'withdraw' ? '#ef4444' : '#d4af37',
                color: activeTab === 'deposit' || activeTab === 'withdraw' ? '#fff' : '#000',
                boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
                transition: 'all 0.2s scale'
              }}
            >
              تنفيذ العملية
            </button>
          </form>
        </div>

        {/* Right Column: Advanced Transaction Ledger (Col 7) */}
        <div className="lg:col-span-7" style={{ background: '#111111', border: '1px solid #222222', borderRadius: 18, padding: 20, boxShadow: '0 10px 45px rgba(0,0,0,0.6)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15, flexWrap: 'wrap', gap: 10 }}>
            <h3 style={{ color: '#d4af37', margin: 0, fontSize: 16, fontWeight: 700 }}>
              <i className="fas fa-list-check" /> دفتر الحسابات العام وسجل المعاملات
            </h3>
            
            <button
              onClick={() => {
                setStatementUserId(null);
                setShowStatement(true);
              }}
              className="btn-outline-gold"
              style={{
                padding: '6px 12px', borderRadius: 8,
                fontSize: 12, cursor: 'pointer'
              }}
            >
              <i className="fas fa-print" /> طباعة كشف حساب
            </button>
          </div>
 
          {/* Ledger filters */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-[10px] mb-[15px]" style={{ padding: 12, background: '#1a1a1a', borderRadius: 12, border: '1px solid #222222' }}>
            <div>
              <label style={{ color: '#888', fontSize: 11, display: 'block', marginBottom: 4 }}>تصنيف الحركة</label>
              <select 
                className="input-field" 
                value={ledgerTypeFilter} 
                onChange={e => setLedgerTypeFilter(e.target.value)}
                style={{ padding: '6px 10px', fontSize: 12 }}
              >
                <option value="all">كل الحركات المالية</option>
                <option value="credit">إيداعات (وارد)</option>
                <option value="debit">سحوبات وفواتير (صادر)</option>
              </select>
            </div>
            <div>
              <label style={{ color: '#888', fontSize: 11, display: 'block', marginBottom: 4 }}>طريقة الحركة</label>
              <select 
                className="input-field" 
                value={ledgerMethodFilter} 
                onChange={e => setLedgerMethodFilter(e.target.value)}
                style={{ padding: '6px 10px', fontSize: 12 }}
              >
                <option value="all">كل الطرق</option>
                <option value="cash">نقدي (كاش)</option>
                <option value="bank_transfer">حوالة بنكية</option>
                <option value="debt">دين / ذمم</option>
              </select>
            </div>
          </div>

          <div style={{ maxHeight: 420, overflowY: 'auto', paddingRight: 4 }}>
            {filteredTransactions.map(tx => (
              <div key={tx.id} style={{
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                padding: '12px 0', borderBottom: '1px solid #222', fontSize: 13,
              }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
                    <span style={{ color: tx.type === 'credit' ? '#22c55e' : '#ef4444', fontWeight: 800 }}>
                      {tx.type === 'credit' ? '📥 إيداع' : '📤 سحب'} | {tx.amount.toLocaleString('ar-SA')} ل.س
                    </span>
                    {getPaymentBadge(tx.payment_method)}
                  </div>
                  <div style={{ color: '#9ca3af', fontSize: 11, marginTop: 4 }}>
                    المرسل: {tx.user_name || 'المدير'} | المستفيد: {tx.target_name || '—'}
                  </div>
                  <div style={{ color: '#6b7280', fontSize: 11, display: 'flex', justifyContent: 'space-between', marginTop: 2, flexWrap: 'wrap', gap: 5 }}>
                    <span>{tx.description}</span>
                    <span style={{ color: '#4b5563' }}>{new Date(tx.created_at).toLocaleString('ar-SA')}</span>
                  </div>
                </div>
              </div>
            ))}
            
            {filteredTransactions.length === 0 && (
              <p style={{ color: '#6b7280', textAlign: 'center', padding: 40 }}>لا توجد معاملات مطابقة للفلاتر المعينة</p>
            )}
          </div>
        </div>

      </div>

      {/* 3. Account Statement Printing Modal overlay */}
      {showStatement && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.85)',
          display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000, padding: 15
        }}>
          <div style={{
            background: '#111111', border: '1px solid #222222', borderRadius: 16, width: '100%',
            maxWidth: 800, maxHeight: '90vh', display: 'flex', flexDirection: 'column', boxShadow: '0 25px 50px rgba(0,0,0,0.5)'
          }}>
            
            {/* Modal Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '15px 20px', borderBottom: '1px solid #374151' }} className="no-print">
              <h4 style={{ color: '#d4af37', margin: 0, fontSize: 16 }}>
                <i className="fas fa-print" /> استخراج كشف حساب مصرفي وتصديره
              </h4>
              <button 
                onClick={() => setShowStatement(false)} 
                style={{ background: 'transparent', border: 'none', color: '#9ca3af', fontSize: 18, cursor: 'pointer' }}
              >
                <i className="fas fa-times" />
              </button>
            </div>

            {/* Selector on top of modal */}
            <div style={{ padding: '15px 20px', background: '#1a1a1a', borderBottom: '1px solid #222222', display: 'flex', gap: 10, alignItems: 'center' }} className="no-print">
              <span style={{ color: '#fff', fontSize: 13, minWidth: 100 }}>ÙƒØ´Ù Ø­Ø³Ø§Ø¨ Ù„Ù€:</span>
              <select
                className="input-field"
                value={statementUserId || ''}
                onChange={e => setStatementUserId(e.target.value ? parseInt(e.target.value) : null)}
                style={{ maxWidth: 350, margin: 0 }}
              >
                <option value="">-- ÙƒØ´Ù Ø§Ù„ØµÙ†Ø¯ÙˆÙ‚ Ø§Ù„Ø¹Ø§Ù… (ÙƒÙ„ Ø§Ù„Ø¹Ù…Ù„ÙŠØ§Øª) --</option>
                {users.map(u => (
                  <option key={u.id} value={u.id}>
                    {u.full_name} ({u.role === 'employee' ? 'Ù…ÙˆØ¸Ù' : u.role === 'agent' ? 'ÙˆÙƒÙŠÙ„' : u.role === 'admin' ? 'Ù…Ø¯ÙŠØ±' : 'Ù…Ø´ØªØ±Ùƒ'})
                  </option>
                ))}
              </select>
              <button
                onClick={() => window.print()}
                disabled={statementUserId === null}
                className="btn-gold"
                style={{
                  padding: '8px 18px', border: 'none', borderRadius: 8,
                  fontWeight: 900, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6
                }}
              >
                <i className="fas fa-file-pdf" /> Ø·Ø¨Ø§Ø¹Ø© Ø£Ùˆ Ø­ÙØ¸ PDF
              </button>
            </div>

            {/* Printable Statement Sheet */}
            <div id="printable-statement" style={{ padding: 30, overflowY: 'auto', flex: 1, direction: 'rtl', color: '#000', background: '#fff' }}>
              
              {/* Header inside printing sheet */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '3px double #000', paddingBottom: 15, marginBottom: 20 }}>
                <div>
                  <h2 style={{ margin: 0, color: '#000', fontSize: 22, fontWeight: 900 }}>Ø´Ø¨ÙƒØ© ØºØ²Ù„Ø§Ù† Ù†Øª</h2>
                  <span style={{ fontSize: 12, color: '#555' }}>Ø®Ø¯Ù…Ø§Øª Ø§Ù„Ø§ØªØµØ§Ù„Ø§Øª ÙˆØ§Ù„Ø§Ù†ØªØ±Ù†Øª Ø§Ù„Ù„Ø§Ø³Ù„ÙƒÙŠ</span>
                </div>
                <div style={{ textAlign: 'left' }}>
                  <h3 style={{ margin: 0, color: '#000', fontSize: 16, fontWeight: 700 }}>ÙƒØ´Ù Ø­Ø³Ø§Ø¨ Ù…ØµØ±ÙÙŠ Ø±Ø³Ù…ÙŠ</h3>
                  <span style={{ fontSize: 11, color: '#555' }}>ØªØ§Ø±ÙŠØ® Ø§Ù„Ø§Ø³ØªØ®Ø±Ø§Ø¬: {new Date().toLocaleDateString('ar-SA')}</span>
                </div>
              </div>

              {/* User details */}
              {selectedStatementUser ? (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, padding: 12, background: '#f3f4f6', borderRadius: 10, marginBottom: 20, fontSize: 13 }}>
                  <div><strong>Ø§Ù„Ø§Ø³Ù… Ø§Ù„ÙƒØ§Ù…Ù„:</strong> {selectedStatementUser.full_name}</div>
                  <div><strong>Ø§Ù„Ø­Ø³Ø§Ø¨ / Ø§Ù„ÙŠÙˆØ²Ø±:</strong> @{selectedStatementUser.username}</div>
                  <div><strong>Ø§Ù„ØµÙØ© Ø¨Ø§Ù„ÙØ¦Ø©:</strong> {selectedStatementUser.role === 'agent' ? 'ÙˆÙƒÙŠÙ„ Ø´Ø¨ÙƒØ©' : selectedStatementUser.role === 'employee' ? 'Ù…ÙˆØ¸Ù Ù…Ø§Ù„ÙŠ' : 'Ù…Ø´ØªØ±Ùƒ Ø±Ø¦ÙŠØ³ÙŠ'}</div>
                  <div><strong>Ø±Ù‚Ù… Ø§Ù„Ø¬ÙˆØ§Ù„:</strong> {selectedStatementUser.phone || 'â€”'}</div>
                  <div><strong>Ø§Ù„Ø±ØµÙŠØ¯ Ø§Ù„Ù…ØªØ§Ø­ Ø§Ù„Ø­Ø§Ù„ÙŠ:</strong> <span style={{ fontWeight: 800 }}>{selectedStatementUser.wallet_balance.toLocaleString('ar-SA')} Ù„.Ø³</span></div>
                  {selectedStatementUser.role === 'agent' && (
                    <div><strong>Ø­Ø¯ Ø§Ù„Ø³Ø­Ø¨ Ø§Ù„Ø¢Ø¬Ù„ (Ø§Ù„Ø§Ø¦ØªÙ…Ø§Ù†):</strong> {Number(selectedStatementUser.credit_limit || 0).toLocaleString('ar-SA')} Ù„.Ø³</div>
                  )}
                </div>
              ) : (
                <div style={{ padding: 12, background: '#f3f4f6', borderRadius: 10, marginBottom: 20, fontSize: 13 }}>
                  <strong>ØµÙ†Ø¯ÙˆÙ‚ Ø§Ù„Ø¨Ù†Ùƒ Ø§Ù„Ø¹Ø§Ù…:</strong> ØªÙ‚Ø±ÙŠØ± ÙŠØ¹Ø±Ø¶ Ø­Ø±ÙƒØ© Ø§Ù„Ù…Ø¹Ø§Ù…Ù„Ø§Øª Ø§Ù„Ù…Ø§Ù„ÙŠØ© Ø§Ù„Ù…ØªØ¨Ø§Ø¯Ù„Ø© Ù„ÙƒØ§ÙØ© Ø§Ù„Ø­Ø³Ø§Ø¨Ø§Øª.
                </div>
              )}

              {/* Ledger Table */}
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12, border: '1px solid #ccc' }}>
                <thead>
                  <tr style={{ background: '#e5e7eb', borderBottom: '2px solid #000' }}>
                    <th style={{ border: '1px solid #ccc', padding: 8, textAlign: 'right' }}>Ø§Ù„ØªØ§Ø±ÙŠØ®</th>
                    <th style={{ border: '1px solid #ccc', padding: 8, textAlign: 'right' }}>Ù†ÙˆØ¹ Ø§Ù„Ø­Ø±ÙƒØ©</th>
                    <th style={{ border: '1px solid #ccc', padding: 8, textAlign: 'right' }}>Ø§Ù„Ø¨ÙŠØ§Ù† ÙˆØ§Ù„ØªÙØ§ØµÙŠÙ„</th>
                    <th style={{ border: '1px solid #ccc', padding: 8, textAlign: 'right' }}>Ø§Ù„Ø·Ø±ÙŠÙ‚Ø©</th>
                    <th style={{ border: '1px solid #ccc', padding: 8, textAlign: 'left' }}>Ø§Ù„Ù…Ø¨Ù„Øº</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTransactions.map(tx => (
                    <tr key={tx.id} style={{ borderBottom: '1px solid #eee' }}>
                      <td style={{ border: '1px solid #ccc', padding: 8 }}>{new Date(tx.created_at).toLocaleDateString('ar-SA')}</td>
                      <td style={{ border: '1px solid #ccc', padding: 8, color: tx.type === 'credit' ? '#16a34a' : '#dc2626', fontWeight: 700 }}>
                        {tx.type === 'credit' ? 'Ø¥ÙŠØ¯Ø§Ø¹ Ø±ØµÙŠØ¯' : 'Ø®ØµÙ… / Ø³Ø­Ø¨'}
                      </td>
                      <td style={{ border: '1px solid #ccc', padding: 8 }}>{tx.description}</td>
                      <td style={{ border: '1px solid #ccc', padding: 8 }}>
                        {tx.payment_method === 'cash' ? 'Ù†Ù‚Ø¯ÙŠ (ÙƒØ§Ø´)' : tx.payment_method === 'bank_transfer' ? 'Ø­ÙˆØ§Ù„Ø© Ø¨Ù†ÙƒÙŠØ©' : 'Ø°Ù…Ù… / Ø¯ÙŠÙ†'}
                      </td>
                      <td style={{ border: '1px solid #ccc', padding: 8, textAlign: 'left', fontWeight: 700, color: tx.type === 'credit' ? '#16a34a' : '#dc2626' }}>
                        {tx.type === 'credit' ? '+' : '-'}{tx.amount.toLocaleString('ar-SA')}
                      </td>
                    </tr>
                  ))}
                  {filteredTransactions.length === 0 && (
                    <tr>
                      <td colSpan={5} style={{ border: '1px solid #ccc', padding: 20, textAlign: 'center', color: '#777' }}>
                        Ù„Ø§ ØªÙˆØ¬Ø¯ Ù…Ø¹Ø§Ù…Ù„Ø§Øª Ù…Ø³Ø¬Ù„Ø© ÙÙŠ Ù‡Ø°Ø§ Ø§Ù„Ø­Ø³Ø§Ø¨.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>

              {/* Signature section */}
              <div style={{ marginTop: 40, display: 'flex', justifyContent: 'space-between', fontSize: 12, borderTop: '1px dashed #aaa', paddingTop: 20 }}>
                <div>ØªÙˆÙ‚ÙŠØ¹ Ø£Ù…ÙŠÙ† Ø§Ù„ØµÙ†Ø¯ÙˆÙ‚ Ø§Ù„Ù…Ø§Ù„ÙŠ: __________________</div>
                <div>ØªÙˆÙ‚ÙŠØ¹ ÙˆØ®ØªÙ… Ø§Ù„Ø¥Ø¯Ø§Ø±Ø© Ø§Ù„Ø¹Ø§Ù…Ø©: __________________</div>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* CSS stylesheet for print support */}
      <style jsx global>{`
        @media print {
          body * {
            visibility: hidden !important;
          }
          #printable-statement, #printable-statement * {
            visibility: visible !important;
          }
          #printable-statement {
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
