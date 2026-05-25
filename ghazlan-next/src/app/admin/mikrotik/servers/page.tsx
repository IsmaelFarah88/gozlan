'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

export default function MikroTikServers() {
  const [servers, setServers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [testing, setTesting] = useState<number | null>(null);
  const [testResult, setTestResult] = useState<{ [key: number]: any }>({});

  const [form, setForm] = useState({ name: '', host: '', port: '8728', username: 'admin', password: '', type: 'both', location: '', notes: '', is_active: true });

  const load = async () => {
    const res = await fetch('/api/mikrotik/servers');
    const data = await res.json();
    setServers(data.servers || []);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const resetForm = () => {
    setForm({ name: '', host: '', port: '8728', username: 'admin', password: '', type: 'both', location: '', notes: '', is_active: true });
    setEditId(null);
    setShowForm(false);
  };

  const handleEdit = (s: any) => {
    setForm({ name: s.name, host: s.host, port: String(s.port), username: s.username, password: '', type: s.type, location: s.location || '', notes: s.notes || '', is_active: !!s.is_active });
    setEditId(s.id);
    setShowForm(true);
  };

  const handleSave = async () => {
    if (!form.name || !form.host || !form.username) return alert('يرجى تعبئة الحقول المطلوبة');
    const url = editId ? `/api/mikrotik/servers/${editId}` : '/api/mikrotik/servers';
    const method = editId ? 'PUT' : 'POST';
    const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...form, port: Number(form.port) }) });
    const data = await res.json();
    if (data.success) { resetForm(); load(); }
    else alert(data.error || 'حدث خطأ');
  };

  const handleDelete = async (id: number) => {
    if (!confirm('هل تريد حذف هذا السيرفر؟')) return;
    await fetch(`/api/mikrotik/servers/${id}`, { method: 'DELETE' });
    load();
  };

  const handleTest = async (id: number) => {
    setTesting(id);
    setTestResult(prev => ({ ...prev, [id]: { testing: true } }));
    const res = await fetch(`/api/mikrotik/servers/${id}/test`, { method: 'POST' });
    const data = await res.json();
    setTestResult(prev => ({ ...prev, [id]: data }));
    setTesting(null);
  };

  if (loading) {
    return <div style={{ textAlign: 'center', color: '#666', padding: 60 }}>جاري التحميل...</div>;
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 25 }}>
        <h1 style={{ fontSize: 22, fontWeight: 900, color: '#d4af37', margin: 0 }}>إدارة سيرفرات الميكروتك</h1>
        <button onClick={() => { resetForm(); setShowForm(!showForm); }} style={{
          padding: '10px 20px', background: showForm ? '#ef4444' : '#d4af37', color: showForm ? '#fff' : '#000',
          border: 'none', borderRadius: 12, cursor: 'pointer', fontWeight: 700, fontSize: 14,
        }}>
          <i className={`fas fa-${showForm ? 'times' : 'plus'}`} /> {showForm ? 'إغلاق' : 'إضافة سيرفر'}
        </button>
      </div>

      {showForm && (
        <div style={{ background: '#111', borderRadius: 15, border: '1px solid #333', padding: 25, marginBottom: 25 }}>
          <h3 style={{ color: '#d4af37', margin: '0 0 20px 0' }}>{editId ? 'تعديل السيرفر' : 'إضافة سيرفر جديد'}</h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 15 }}>
            <div>
              <label style={{ display: 'block', color: '#888', fontSize: 13, marginBottom: 5 }}>الاسم *</label>
              <input value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} placeholder="السيرفر الرئيسي" style={{ width: '100%', padding: 10, borderRadius: 10, border: '1px solid #333', background: '#0c0c0c', color: '#fff' }} />
            </div>
            <div>
              <label style={{ display: 'block', color: '#888', fontSize: 13, marginBottom: 5 }}>المضيف (IP) *</label>
              <input value={form.host} onChange={e => setForm(p => ({ ...p, host: e.target.value }))} placeholder="192.168.1.30" style={{ width: '100%', padding: 10, borderRadius: 10, border: '1px solid #333', background: '#0c0c0c', color: '#fff' }} />
            </div>
            <div>
              <label style={{ display: 'block', color: '#888', fontSize: 13, marginBottom: 5 }}>المنفذ</label>
              <input value={form.port} onChange={e => setForm(p => ({ ...p, port: e.target.value }))} placeholder="8728" style={{ width: '100%', padding: 10, borderRadius: 10, border: '1px solid #333', background: '#0c0c0c', color: '#fff' }} />
            </div>
            <div>
              <label style={{ display: 'block', color: '#888', fontSize: 13, marginBottom: 5 }}>اسم المستخدم *</label>
              <input value={form.username} onChange={e => setForm(p => ({ ...p, username: e.target.value }))} placeholder="admin" style={{ width: '100%', padding: 10, borderRadius: 10, border: '1px solid #333', background: '#0c0c0c', color: '#fff' }} />
            </div>
            <div>
              <label style={{ display: 'block', color: '#888', fontSize: 13, marginBottom: 5 }}>كلمة المرور</label>
              <input type="password" value={form.password} onChange={e => setForm(p => ({ ...p, password: e.target.value }))} placeholder="********" style={{ width: '100%', padding: 10, borderRadius: 10, border: '1px solid #333', background: '#0c0c0c', color: '#fff' }} />
            </div>
            <div>
              <label style={{ display: 'block', color: '#888', fontSize: 13, marginBottom: 5 }}>النوع</label>
              <select value={form.type} onChange={e => setForm(p => ({ ...p, type: e.target.value }))} style={{ width: '100%', padding: 10, borderRadius: 10, border: '1px solid #333', background: '#0c0c0c', color: '#fff' }}>
                <option value="both">PPPoE + Hotspot</option>
                <option value="pppoe">PPPoE فقط</option>
                <option value="hotspot">Hotspot فقط</option>
              </select>
            </div>
            <div>
              <label style={{ display: 'block', color: '#888', fontSize: 13, marginBottom: 5 }}>الموقع</label>
              <input value={form.location} onChange={e => setForm(p => ({ ...p, location: e.target.value }))} placeholder="المكتب الرئيسي" style={{ width: '100%', padding: 10, borderRadius: 10, border: '1px solid #333', background: '#0c0c0c', color: '#fff' }} />
            </div>
            <div>
              <label style={{ display: 'block', color: '#888', fontSize: 13, marginBottom: 5 }}>نشط</label>
              <label style={{ display: 'flex', alignItems: 'center', gap: 10, color: '#fff', marginTop: 8 }}>
                <input type="checkbox" checked={form.is_active} onChange={e => setForm(p => ({ ...p, is_active: e.target.checked }))} />
                السيرفر فعال
              </label>
            </div>
          </div>
          <div style={{ marginTop: 15 }}>
            <label style={{ display: 'block', color: '#888', fontSize: 13, marginBottom: 5 }}>ملاحظات</label>
            <textarea value={form.notes} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))} rows={2} style={{ width: '100%', padding: 10, borderRadius: 10, border: '1px solid #333', background: '#0c0c0c', color: '#fff' }} />
          </div>
          <button onClick={handleSave} style={{
            marginTop: 20, padding: '12px 30px', background: '#d4af37', color: '#000',
            border: 'none', borderRadius: 12, cursor: 'pointer', fontWeight: 700, fontSize: 14,
          }}>
            <i className="fas fa-save" /> {editId ? 'حفظ التعديلات' : 'إضافة السيرفر'}
          </button>
        </div>
      )}

      <div style={{ display: 'grid', gap: 15 }}>
        {servers.map(s => {
          const tr = testResult[s.id];
          return (
            <div key={s.id} style={{ background: '#111', borderRadius: 15, border: '1px solid #333', padding: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <i className="fas fa-server" style={{ fontSize: 20, color: s.is_active ? '#22c55e' : '#ef4444' }} />
                    <span style={{ color: '#d4af37', fontWeight: 800, fontSize: 16 }}>{s.name}</span>
                    <span style={{ padding: '2px 8px', borderRadius: 6, fontSize: 11, background: s.is_active ? 'rgba(34,197,94,0.2)' : 'rgba(239,68,68,0.2)', color: s.is_active ? '#22c55e' : '#ef4444' }}>
                      {s.is_active ? 'نشط' : 'موقف'}
                    </span>
                    <span style={{ padding: '2px 8px', borderRadius: 6, fontSize: 11, background: 'rgba(212,175,55,0.2)', color: '#d4af37' }}>{s.type}</span>
                  </div>
                  <div style={{ color: '#888', fontSize: 13, marginTop: 5 }}>{s.host}:{s.port}</div>
                  {s.location && <div style={{ color: '#666', fontSize: 12 }}>{s.location}</div>}
                  {s.notes && <div style={{ color: '#555', fontSize: 12, marginTop: 3, fontStyle: 'italic' }}>{s.notes}</div>}
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button onClick={() => handleTest(s.id)} disabled={testing === s.id} style={{
                    padding: '8px 15px', background: testing === s.id ? '#666' : '#22c55e', color: '#fff',
                    border: 'none', borderRadius: 10, cursor: 'pointer', fontWeight: 700, fontSize: 12,
                  }}>
                    <i className="fas fa-plug" /> {testing === s.id ? 'جاري...' : 'اختبار الاتصال'}
                  </button>
                  <button onClick={() => handleEdit(s)} style={{ padding: '8px 15px', background: '#3b82f6', color: '#fff', border: 'none', borderRadius: 10, cursor: 'pointer', fontWeight: 700, fontSize: 12 }}>
                    <i className="fas fa-edit" />
                  </button>
                  <button onClick={() => handleDelete(s.id)} style={{ padding: '8px 15px', background: '#ef4444', color: '#fff', border: 'none', borderRadius: 10, cursor: 'pointer', fontWeight: 700, fontSize: 12 }}>
                    <i className="fas fa-trash" />
                  </button>
                </div>
              </div>
              {tr && (
                <div style={{ marginTop: 10, padding: 10, borderRadius: 10, background: tr.testing ? 'rgba(212,175,55,0.1)' : tr.success ? 'rgba(34,197,94,0.1)' : 'rgba(239,68,68,0.1)' }}>
                  {tr.testing ? (
                    <span style={{ color: '#d4af37' }}>جاري اختبار الاتصال...</span>
                  ) : tr.success ? (
                    <span style={{ color: '#22c55e' }}>✅ متصل: {tr.identity}</span>
                  ) : (
                    <span style={{ color: '#ef4444' }}>❌ فشل: {tr.error}</span>
                  )}
                </div>
              )}
            </div>
          );
        })}
        {servers.length === 0 && (
          <div style={{ background: '#111', borderRadius: 15, border: '1px solid #333', padding: 50, textAlign: 'center', color: '#888' }}>
            <i className="fas fa-server" style={{ fontSize: 40, marginBottom: 10 }} /><br />
            لا يوجد سيرفرات ميكروتك
          </div>
        )}
      </div>
    </div>
  );
}
