'use client';

import { useEffect, useState } from 'react';

interface Plan {
  id: number;
  name: string;
  price: number;
  speed_limit: string | null;
  mikrotik_profile: string;
  is_active: number;
}

export default function AdminPlans() {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [editingPlan, setEditingPlan] = useState<Plan | null>(null);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');
  
  const [form, setForm] = useState({
    name: '',
    price: '',
    speed_limit: '',
    mikrotik_profile: '',
  });

  const fetchPlans = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/plans');
      const data = await res.json();
      setPlans(data.plans || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPlans();
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name || !form.price || !form.mikrotik_profile) return;

    try {
      const res = await fetch('/api/plans', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.name,
          price: parseFloat(form.price),
          speed_limit: form.speed_limit || null,
          mikrotik_profile: form.mikrotik_profile,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setMsg('✅ تمت إضافة الباقة بنجاح');
        setShowAdd(false);
        setForm({ name: '', price: '', speed_limit: '', mikrotik_profile: '' });
        fetchPlans();
      } else {
        setMsg(`❌ ${data.error}`);
      }
    } catch {
      setMsg('❌ خطأ في الاتصال بالخادم');
    }
    setTimeout(() => setMsg(''), 3000);
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPlan) return;

    try {
      const res = await fetch('/api/plans', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editingPlan),
      });
      const data = await res.json();
      if (res.ok) {
        setMsg('✅ تم تعديل الباقة بنجاح');
        setEditingPlan(null);
        fetchPlans();
      } else {
        setMsg(`❌ ${data.error}`);
      }
    } catch {
      setMsg('❌ خطأ في الاتصال بالخادم');
    }
    setTimeout(() => setMsg(''), 3000);
  };

  const handleDelete = async (id: number) => {
    if (!confirm('هل أنت متأكد من حذف هذه الباقة؟ لا يمكن التراجع عن هذا الإجراء.')) return;

    try {
      const res = await fetch(`/api/plans?id=${id}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (res.ok) {
        setMsg('✅ تم حذف الباقة بنجاح');
        fetchPlans();
      } else {
        alert(data.error || 'حدث خطأ أثناء الحذف');
      }
    } catch {
      alert('خطأ في الاتصال بالخادم');
    }
  };

  return (
    <div>
      <div className="flex flex-col sm:flex-row gap-[12px] justify-between items-start sm:items-center mb-[20px]">
        <h2 style={{ color: '#d4af37', margin: 0 }}>⚙️ إدارة باقات الاشتراكات</h2>
        <button
          onClick={() => {
            setEditingPlan(null);
            setShowAdd(!showAdd);
          }}
          className="btn-gold"
          style={{ padding: '10px 20px', border: 'none', borderRadius: 12, cursor: 'pointer', fontWeight: 700 }}
        >
          <i className={`fas fa-${showAdd ? 'times' : 'plus'}`} /> {showAdd ? 'إلغاء' : 'إضافة باقة'}
        </button>
      </div>

      {msg && (
        <div style={{
          padding: 12, marginBottom: 15, borderRadius: 10, textAlign: 'center', fontWeight: 700, fontSize: 14,
          background: msg.includes('✅') ? 'rgba(34,197,94,0.1)' : 'rgba(239,68,68,0.1)',
          color: msg.includes('✅') ? '#22c55e' : '#ef4444',
        }}>
          {msg}
        </div>
      )}

      {/* Add Plan Form */}
      {showAdd && (
        <div style={{ background: '#111', border: '1px solid #d4af37', borderRadius: 15, padding: 20, marginBottom: 20 }}>
          <h3 style={{ color: '#d4af37', marginTop: 0, marginBottom: 15, fontSize: 16 }}>إضافة باقة جديدة</h3>
          <form onSubmit={handleAdd} className="grid grid-cols-1 sm:grid-cols-2 gap-[12px]">
            <div>
              <label style={{ color: '#888', fontSize: 12, display: 'block', marginBottom: 4 }}>اسم الباقة (مثال: 8M)</label>
              <input className="input-field" placeholder="اسم الباقة" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required />
            </div>
            <div>
              <label style={{ color: '#888', fontSize: 12, display: 'block', marginBottom: 4 }}>السعر (ل.س)</label>
              <input className="input-field" type="number" placeholder="سعر الباقة" value={form.price} onChange={e => setForm({ ...form, price: e.target.value })} required />
            </div>
            <div>
              <label style={{ color: '#888', fontSize: 12, display: 'block', marginBottom: 4 }}>تحديد السرعة (اختياري)</label>
              <input className="input-field" placeholder="مثال: 8M/1M" value={form.speed_limit} onChange={e => setForm({ ...form, speed_limit: e.target.value })} />
            </div>
            <div>
              <label style={{ color: '#888', fontSize: 12, display: 'block', marginBottom: 4 }}>اسم البروفايل في المايكروتك *</label>
              <input className="input-field" placeholder="مثال: plan_8m" value={form.mikrotik_profile} onChange={e => setForm({ ...form, mikrotik_profile: e.target.value })} required />
            </div>
            <button type="submit" className="btn-gold" style={{ gridColumn: 'span 2', padding: 12, border: 'none', borderRadius: 12, cursor: 'pointer', fontWeight: 700, marginTop: 5 }}>
              <i className="fas fa-save" /> حفظ الباقة
            </button>
          </form>
        </div>
      )}

      {/* Edit Plan Form */}
      {editingPlan && (
        <div style={{ background: '#111', border: '1px solid #f59e0b', borderRadius: 15, padding: 20, marginBottom: 20 }}>
          <h3 style={{ color: '#f59e0b', marginTop: 0, marginBottom: 15, fontSize: 16 }}>تعديل الباقة: {editingPlan.name}</h3>
          <form onSubmit={handleEdit} className="grid grid-cols-1 sm:grid-cols-2 gap-[12px]">
            <div>
              <label style={{ color: '#888', fontSize: 12, display: 'block', marginBottom: 4 }}>اسم الباقة</label>
              <input className="input-field" value={editingPlan.name} onChange={e => setEditingPlan({ ...editingPlan, name: e.target.value })} required />
            </div>
            <div>
              <label style={{ color: '#888', fontSize: 12, display: 'block', marginBottom: 4 }}>السعر (ل.س)</label>
              <input className="input-field" type="number" value={editingPlan.price} onChange={e => setEditingPlan({ ...editingPlan, price: parseFloat(e.target.value) || 0 })} required />
            </div>
            <div>
              <label style={{ color: '#888', fontSize: 12, display: 'block', marginBottom: 4 }}>تحديد السرعة (اختياري)</label>
              <input className="input-field" value={editingPlan.speed_limit || ''} onChange={e => setEditingPlan({ ...editingPlan, speed_limit: e.target.value })} />
            </div>
            <div>
              <label style={{ color: '#888', fontSize: 12, display: 'block', marginBottom: 4 }}>اسم بروفايل مايكروتك</label>
              <input className="input-field" value={editingPlan.mikrotik_profile} onChange={e => setEditingPlan({ ...editingPlan, mikrotik_profile: e.target.value })} required />
            </div>
            <div style={{ gridColumn: 'span 2', display: 'flex', alignItems: 'center', gap: 10 }}>
              <label style={{ color: '#fff', fontSize: 13, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}>
                <input type="checkbox" checked={editingPlan.is_active === 1} onChange={e => setEditingPlan({ ...editingPlan, is_active: e.target.checked ? 1 : 0 })} />
                الباقة نشطة وقابلة للاستخدام
              </label>
            </div>
            <div style={{ gridColumn: 'span 2', display: 'flex', gap: 10, marginTop: 5 }}>
              <button type="submit" className="btn-gold" style={{ flex: 1, padding: 12, border: 'none', borderRadius: 12, cursor: 'pointer', fontWeight: 700 }}>
                <i className="fas fa-save" /> حفظ التعديلات
              </button>
              <button type="button" onClick={() => setEditingPlan(null)} style={{ padding: '12px 20px', background: '#222', color: '#aaa', border: 'none', borderRadius: 12, cursor: 'pointer' }}>
                إلغاء
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Plans List Table */}
      {loading ? (
        <div style={{ textAlign: 'center', color: '#666', padding: 40 }}>جاري تحميل الباقات...</div>
      ) : (
        <div style={{ background: '#111', borderRadius: 15, border: '1px solid #222', overflowX: 'auto', width: '100%' }}>
          <table className="data-table" style={{ fontSize: 13, minWidth: 650 }}>
            <thead>
              <tr>
                <th>اسم الباقة</th>
                <th>السعر (ل.س)</th>
                <th>تحديد السرعة</th>
                <th>بروفايل المايكروتك</th>
                <th>الحالة</th>
                <th style={{ width: 120 }}>العمليات</th>
              </tr>
            </thead>
            <tbody>
              {plans.map(plan => (
                <tr key={plan.id}>
                  <td style={{ color: '#d4af37', fontWeight: 700 }}>{plan.name}</td>
                  <td style={{ fontWeight: 700 }}>{plan.price.toLocaleString('ar-SA')}</td>
                  <td style={{ color: '#888' }}>{plan.speed_limit || '—'}</td>
                  <td style={{ fontFamily: 'monospace', color: '#3b82f6' }}>{plan.mikrotik_profile}</td>
                  <td>
                    <span style={{
                      padding: '2px 8px', borderRadius: 8, fontSize: 11,
                      background: plan.is_active ? 'rgba(34,197,94,0.15)' : 'rgba(239,68,68,0.15)',
                      color: plan.is_active ? '#22c55e' : '#ef4444',
                      fontWeight: 700,
                    }}>
                      {plan.is_active ? 'نشطة' : 'ملغاة'}
                    </span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        onClick={() => {
                          setShowAdd(false);
                          setEditingPlan(plan);
                        }}
                        style={{ padding: '4px 8px', background: '#f59e0b', color: '#000', border: 'none', borderRadius: 6, cursor: 'pointer', fontSize: 11, fontWeight: 700 }}
                      >
                        تعديل
                      </button>
                      <button
                        onClick={() => handleDelete(plan.id)}
                        style={{ padding: '4px 8px', background: '#ef4444', color: '#fff', border: 'none', borderRadius: 6, cursor: 'pointer', fontSize: 11 }}
                      >
                        حذف
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {plans.length === 0 && (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', color: '#666', padding: 30 }}>لا توجد باقات مضافة بعد</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
