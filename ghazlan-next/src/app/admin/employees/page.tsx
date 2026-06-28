'use client';

import { useEffect, useState } from 'react';

interface User {
  id: number;
  username: string;
  full_name: string;
  role: string;
  phone: string;
  wallet_balance: number;
  is_active: number;
}

export default function AdminEmployees() {
  const [employees, setEmployees] = useState<User[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ username: '', password: '', full_name: '', phone: '' });

  const fetchData = async () => {
    const res = await fetch('/api/users?role=employee');
    const data = await res.json();
    setEmployees(data.users || []);
  };

  useEffect(() => { fetchData(); }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, role: 'employee' }),
      });
      const data = await res.json();
      if (res.ok) {
        setShowAdd(false);
        setForm({ username: '', password: '', full_name: '', phone: '' });
        fetchData();
        alert('✅ تم إضافة الموظف بنجاح');
      } else {
        alert(`❌ ${data.error || 'فشلت عملية إضافة الموظف'}`);
      }
    } catch {
      alert('❌ خطأ في الاتصال بالخادم');
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 20 }}>
        <h2 style={{ color: '#d4af37', margin: 0 }}>إدارة الموظفين</h2>
        <button onClick={() => setShowAdd(!showAdd)} className="btn-gold" style={{ padding: '10px 20px', border: 'none', borderRadius: 12, cursor: 'pointer', fontWeight: 700 }}>
          <i className="fas fa-plus" /> إضافة موظف
        </button>
      </div>

      {showAdd && (
        <div style={{ background: '#111', border: '1px solid #d4af37', borderRadius: 15, padding: 20, marginBottom: 20 }}>
          <form onSubmit={handleAdd} className="grid grid-cols-1 sm:grid-cols-2 gap-[10px]">
            <input className="input-field" placeholder="اسم المستخدم" value={form.username} onChange={e => setForm({ ...form, username: e.target.value })} required />
            <input className="input-field" type="password" placeholder="كلمة المرور" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} required />
            <input className="input-field" placeholder="الاسم الكامل" value={form.full_name} onChange={e => setForm({ ...form, full_name: e.target.value })} required />
            <input className="input-field" placeholder="رقم الهاتف" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} />
            <button type="submit" className="btn-gold" style={{ gridColumn: 'span 2', padding: 12, border: 'none', borderRadius: 12, cursor: 'pointer', fontWeight: 700 }}>
              <i className="fas fa-save" /> حفظ
            </button>
          </form>
        </div>
      )}

      <div style={{ display: 'grid', gap: 15 }}>
        {employees.map(emp => (
          <div key={emp.id} style={{ background: '#111', border: '1px solid #222', borderRadius: 15, padding: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontWeight: 900, color: '#fff' }}>{emp.full_name}</div>
              <div style={{ color: '#888', fontSize: 13 }}>@{emp.username} | {emp.phone || '—'}</div>
            </div>
            <div style={{ textAlign: 'left' }}>
              <div style={{ color: '#d4af37', fontWeight: 700 }}>{emp.wallet_balance.toLocaleString('ar-SA')} ل.س</div>
              <div style={{ color: emp.is_active ? '#22c55e' : '#ef4444', fontSize: 12 }}>
                {emp.is_active ? 'نشط' : 'موقوف'}
              </div>
            </div>
          </div>
        ))}
        {employees.length === 0 && (
          <p style={{ color: '#666', textAlign: 'center', padding: 40 }}>لا يوجد موظفين بعد</p>
        )}
      </div>
    </div>
  );
}
