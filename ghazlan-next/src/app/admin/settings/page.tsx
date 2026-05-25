'use client';

import { useEffect, useState } from 'react';

export default function AdminSettings() {
  const [form, setForm] = useState({
    admin_phone: '',
    plan_2m_price: 15000,
    plan_4m_price: 20000,
    plan_6m_price: 25000,
    plan_8m_price: 30000,
    plan_16m_price: 50000,
    plan_24m_price: 70000,
    plan_30m_price: 30000,
    plan_60m_price: 50000,
    plan_120m_price: 80000,
    mikrotik_host: '192.168.1.121',
    mikrotik_user: 'admin',
    mikrotik_pass: '123456',
    mikrotik_port: 8728,
    whatsapp_gateway_url: '',
    whatsapp_gateway_token: '',
  });
  const [msg, setMsg] = useState('');

  useEffect(() => {
    fetch('/api/settings').then(r => r.json()).then(data => {
      if (data.settings) {
        setForm(prev => ({ ...prev, ...data.settings }));
      }
    });
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    setMsg(data.success ? '✅ تم حفظ الإعدادات' : '❌ حدث خطأ');
    setTimeout(() => setMsg(''), 3000);
  };

  const plans = [
    { key: 'plan_2m_price', label: 'باقة 2 ميجا' },
    { key: 'plan_4m_price', label: 'باقة 4 ميجا' },
    { key: 'plan_6m_price', label: 'باقة 6 ميجا' },
    { key: 'plan_8m_price', label: 'باقة 8 ميجا' },
    { key: 'plan_16m_price', label: 'باقة 16 ميجا' },
    { key: 'plan_24m_price', label: 'باقة 24 ميجا' },
    { key: 'plan_30m_price', label: 'باقة 30 ميجا' },
    { key: 'plan_60m_price', label: 'باقة 60 ميجا' },
    { key: 'plan_120m_price', label: 'باقة 120 ميجا' },
  ];

  return (
    <div>
      <h2 style={{ color: '#d4af37', marginBottom: 20 }}>إعدادات النظام</h2>

      {msg && (
        <div style={{ padding: 12, marginBottom: 15, borderRadius: 10, background: msg.includes('✅') ? 'rgba(34,197,94,0.1)' : 'rgba(239,68,68,0.1)', color: msg.includes('✅') ? '#22c55e' : '#ef4444', textAlign: 'center', fontWeight: 700 }}>
          {msg}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div style={{ background: '#111', border: '1px solid #333', borderRadius: 15, padding: 20, marginBottom: 20 }}>
          <h3 style={{ color: '#d4af37', marginBottom: 15 }}>📱 معلومات التواصل</h3>
          <div style={{ maxWidth: 400 }}>
            <label style={{ color: '#888', fontSize: 13, display: 'block', marginBottom: 5 }}>رقم هاتف الإدارة (واتساب)</label>
            <input className="input-field" value={form.admin_phone} onChange={e => setForm({ ...form, admin_phone: e.target.value })} placeholder="مثال: 0966655202" />
          </div>
        </div>

        <div style={{ background: '#111', border: '1px solid #333', borderRadius: 15, padding: 20, marginBottom: 20 }}>
          <h3 style={{ color: '#d4af37', marginBottom: 15 }}>💬 إعدادات بوابة الواتساب</h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 15 }}>
            <div>
              <label style={{ color: '#888', fontSize: 13, display: 'block', marginBottom: 5 }}>رابط البوابة (API URL)</label>
              <input className="input-field" value={form.whatsapp_gateway_url} onChange={e => setForm({ ...form, whatsapp_gateway_url: e.target.value })} placeholder="https://api.whatsapp.com/send" />
            </div>
            <div>
              <label style={{ color: '#888', fontSize: 13, display: 'block', marginBottom: 5 }}>رمز الوصول (Token)</label>
              <input className="input-field" type="password" value={form.whatsapp_gateway_token} onChange={e => setForm({ ...form, whatsapp_gateway_token: e.target.value })} placeholder="Token" />
            </div>
          </div>
        </div>

        <div style={{ background: '#111', border: '1px solid #333', borderRadius: 15, padding: 20, marginBottom: 20 }}>
          <h3 style={{ color: '#d4af37', marginBottom: 15 }}>📶 أسعار الباقات</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 15 }}>
            {plans.map(p => (
              <div key={p.key}>
                <label style={{ color: '#888', fontSize: 13, display: 'block', marginBottom: 5 }}>{p.label}</label>
                <input className="input-field" type="number" value={(form as any)[p.key]} onChange={e => setForm({ ...form, [p.key]: parseInt(e.target.value) || 0 })} />
              </div>
            ))}
          </div>
        </div>

        <div style={{ background: '#111', border: '1px solid #333', borderRadius: 15, padding: 20, marginBottom: 20 }}>
          <h3 style={{ color: '#d4af37', marginBottom: 15 }}>🔌 إعدادات المايكروتيك</h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 15 }}>
            <div>
              <label style={{ color: '#888', fontSize: 13, display: 'block', marginBottom: 5 }}>IP السيرفر</label>
              <input className="input-field" value={form.mikrotik_host} onChange={e => setForm({ ...form, mikrotik_host: e.target.value })} placeholder="192.168.1.121" />
            </div>
            <div>
              <label style={{ color: '#888', fontSize: 13, display: 'block', marginBottom: 5 }}>المنفذ (Port)</label>
              <input className="input-field" type="number" value={form.mikrotik_port} onChange={e => setForm({ ...form, mikrotik_port: parseInt(e.target.value) || 8728 })} />
            </div>
            <div>
              <label style={{ color: '#888', fontSize: 13, display: 'block', marginBottom: 5 }}>اسم المستخدم</label>
              <input className="input-field" value={form.mikrotik_user} onChange={e => setForm({ ...form, mikrotik_user: e.target.value })} placeholder="admin" />
            </div>
            <div>
              <label style={{ color: '#888', fontSize: 13, display: 'block', marginBottom: 5 }}>كلمة المرور</label>
              <input className="input-field" type="password" value={form.mikrotik_pass} onChange={e => setForm({ ...form, mikrotik_pass: e.target.value })} placeholder="••••••" />
            </div>
          </div>
        </div>

        <button type="submit" className="btn-gold" style={{ padding: '14px 40px', border: 'none', borderRadius: 12, cursor: 'pointer', fontWeight: 700, fontSize: 16 }}>
          <i className="fas fa-save" /> حفظ الإعدادات
        </button>
      </form>
    </div>
  );
}
