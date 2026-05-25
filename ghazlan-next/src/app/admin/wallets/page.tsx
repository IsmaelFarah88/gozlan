'use client';

import { useEffect, useState } from 'react';

interface User {
  id: number;
  username: string;
  full_name: string;
  role: string;
  phone: string;
  wallet_balance: number;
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
  
  // Filtering and searching states
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const fetchUsers = async () => {
    const res = await fetch('/api/users');
    const data = await res.json();
    setUsers((data.users || []).filter((u: User) => u.role === 'employee' || u.role === 'agent' || u.role === 'subscriber'));
  };

  const fetchTransactions = async (userId?: number) => {
    const url = userId ? `/api/wallet/transactions?user_id=${userId}` : '/api/wallet/transactions';
    const res = await fetch(url);
    const data = await res.json();
    setTransactions(data.transactions || []);
  };

  useEffect(() => {
    fetchUsers();
    fetchTransactions();
  }, []);

  // Compute filtered users list dynamically
  const filteredUsers = users.filter(u => {
    if (roleFilter !== 'all' && u.role !== roleFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchName = (u.full_name || '').toLowerCase().includes(q);
      const matchUser = (u.username || '').toLowerCase().includes(q);
      return matchName || matchUser;
    }
    return true;
  });

  const handleTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser || !amount) return;

    const res = await fetch('/api/wallet/transfer', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        user_id: selectedUser,
        amount: parseFloat(amount),
        payment_method: paymentMethod,
        description: description,
      }),
    });
    const data = await res.json();
    if (data.success) {
      setMessage(`✅ تم الشحن بنجاح. الرصيد الجديد: ${data.new_balance.toLocaleString('ar-SA')} ل.س`);
      setAmount('');
      setDescription('');
      setPaymentMethod('cash');
      fetchUsers();
      fetchTransactions(selectedUser);
    } else {
      setMessage(`❌ ${data.error}`);
    }
  };

  const getPaymentBadge = (method?: string) => {
    if (!method) return null;
    const styles: Record<string, { bg: string; color: string; text: string; icon: string }> = {
      cash: { bg: 'rgba(34,197,94,0.15)', color: '#22c55e', text: 'نقدي (كاش)', icon: 'fa-money-bill-wave' },
      debt: { bg: 'rgba(239,68,68,0.15)', color: '#ef4444', text: 'ذمم (دين)', icon: 'fa-file-invoice-dollar' },
      bank_transfer: { bg: 'rgba(59,130,246,0.15)', color: '#3b82f6', text: 'حوالة بنكية', icon: 'fa-university' },
    };
    const info = styles[method] || styles.cash;
    return (
      <span style={{
        padding: '2px 8px', borderRadius: 8, fontSize: 11, fontWeight: 600,
        background: info.bg, color: info.color, display: 'inline-flex', alignItems: 'center', gap: 4, marginRight: 8
      }}>
        <i className={`fas ${info.icon}`} /> {info.text}
      </span>
    );
  };

  return (
    <div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
        <div style={{ background: '#111', border: '1px solid #333', borderRadius: 15, padding: 20 }}>
          <h3 style={{ color: '#d4af37', marginBottom: 15 }}>
            <i className="fas fa-money-bill-transfer" /> شحن رصيد المحافظ (وكيل / موظف / مشترك)
          </h3>
          <form onSubmit={handleTransfer}>
            {/* Filters */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 12 }}>
              <div>
                <label style={{ color: '#888', fontSize: 12, display: 'block', marginBottom: 4 }}>تصفية حسب الفئة</label>
                <select 
                  className="input-field" 
                  value={roleFilter} 
                  onChange={e => {
                    setRoleFilter(e.target.value);
                    setSelectedUser(null);
                  }}
                >
                  <option value="all">الكل</option>
                  <option value="subscriber">مشتركين</option>
                  <option value="agent">وكلاء</option>
                  <option value="employee">موظفين</option>
                </select>
              </div>
              <div>
                <label style={{ color: '#888', fontSize: 12, display: 'block', marginBottom: 4 }}>بحث بالاسم أو اليوزر</label>
                <input 
                  className="input-field" 
                  placeholder="اكتب للبحث..." 
                  value={searchQuery} 
                  onChange={e => {
                    setSearchQuery(e.target.value);
                    setSelectedUser(null);
                  }} 
                />
              </div>
            </div>

            <div style={{ marginBottom: 12 }}>
              <label style={{ color: '#888', fontSize: 12, display: 'block', marginBottom: 4 }}>
                المستلم ({filteredUsers.length} متاح)
              </label>
              <select className="input-field" value={selectedUser || ''} onChange={e => setSelectedUser(parseInt(e.target.value))} required>
                <option value="">اختر المستخدم للمحفظة</option>
                {filteredUsers.map(u => (
                  <option key={u.id} value={u.id}>
                    {u.full_name} ({u.role === 'employee' ? 'موظف' : u.role === 'agent' ? 'وكيل' : 'مشترك'}) - الرصيد: {u.wallet_balance.toLocaleString('ar-SA')} ل.س
                  </option>
                ))}
              </select>
            </div>
            <div style={{ marginBottom: 12 }}>
              <label style={{ color: '#888', fontSize: 12, display: 'block', marginBottom: 4 }}>المبلغ (ل.س)</label>
              <input className="input-field" type="number" placeholder="أدخل قيمة الشحن" value={amount} onChange={e => setAmount(e.target.value)} required />
            </div>
            <div style={{ marginBottom: 12 }}>
              <label style={{ color: '#888', fontSize: 12, display: 'block', marginBottom: 4 }}>نوع الدفعة المالية (الرقابة)</label>
              <select className="input-field" value={paymentMethod} onChange={e => setPaymentMethod(e.target.value)} required>
                <option value="cash">💵 نقدي (كاش مستلم)</option>
                <option value="debt">📝 ذمم (دين مؤجل للوكيل)</option>
                <option value="bank_transfer">🏦 حوالة بنكية / محفظة إلكترونية</option>
              </select>
            </div>
            <div style={{ marginBottom: 15 }}>
              <label style={{ color: '#888', fontSize: 12, display: 'block', marginBottom: 4 }}>ملاحظات إضافية (اختياري)</label>
              <input className="input-field" placeholder="مثال: دفعة شحن باقات مايو..." value={description} onChange={e => setDescription(e.target.value)} />
            </div>
            <button type="submit" className="btn-gold" style={{ width: '100%', padding: 12, border: 'none', borderRadius: 12, cursor: 'pointer', fontWeight: 700 }}>
              <i className="fas fa-paper-plane" /> إرسال وتأكيد الشحن
            </button>
          </form>
          {message && (
            <div style={{ marginTop: 10, padding: 10, background: message.includes('✅') ? 'rgba(34,197,94,0.1)' : 'rgba(239,68,68,0.1)', borderRadius: 10, color: message.includes('✅') ? '#22c55e' : '#ef4444', fontSize: 13 }}>
              {message}
            </div>
          )}
        </div>

        <div style={{ background: '#111', border: '1px solid #333', borderRadius: 15, padding: 20 }}>
          <h3 style={{ color: '#f59e0b', marginBottom: 15 }}>
            <i className="fas fa-clock-rotate-left" /> سجل المقبوضات والشحن المالي
          </h3>
          <div style={{ maxHeight: 450, overflowY: 'auto' }}>
            {transactions.map(tx => (
              <div key={tx.id} style={{
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                padding: '12px 0', borderBottom: '1px solid #222', fontSize: 13,
              }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 5 }}>
                    <span style={{ color: tx.type === 'credit' ? '#22c55e' : '#ef4444', fontWeight: 700 }}>
                      {tx.type === 'credit' ? 'إيداع' : 'سحب'} - {tx.amount.toLocaleString('ar-SA')} ل.س
                    </span>
                    {getPaymentBadge(tx.payment_method)}
                  </div>
                  <div style={{ color: '#666', fontSize: 11, marginTop: 4 }}>
                    المرسِل: {tx.user_name || 'المدير'} | المستلِم: {tx.target_name || '—'}
                  </div>
                  <div style={{ color: '#888', fontSize: 11, display: 'flex', justifyContent: 'space-between', marginTop: 2 }}>
                    <span>{tx.description}</span>
                    <span style={{ color: '#444' }}>{new Date(tx.created_at).toLocaleString('ar-SA')}</span>
                  </div>
                </div>
              </div>
            ))}
            {transactions.length === 0 && (
              <p style={{ color: '#666', textAlign: 'center', padding: 20 }}>لا توجد معاملات</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
