'use client';

import { useEffect, useState } from 'react';

export default function AdminBroadcast() {
  const [form, setForm] = useState({
    broadcast_title: '📢 إشعار هام من الإدارة',
    broadcast_message: 'مرحباً بكم في شبكة غزلان نت.\nيرجى العلم بأنه سيتم إجراء صيانة مجدولة للسيرفرات فجر يوم الغد الساعة 3:00 صباحاً ولمدة نصف ساعة تقريباً.\nنشكر تفهمكم وتعاونكم معنا.',
    broadcast_active: false,
    broadcast_target: 'all',
  });
  const [msg, setMsg] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/broadcast')
      .then(r => r.json())
      .then(data => {
        if (data.broadcast) {
          setForm({
            broadcast_title: data.broadcast.broadcast_title || '📢 إشعار هام من الإدارة',
            broadcast_message: data.broadcast.broadcast_message || '',
            broadcast_active: !!data.broadcast.broadcast_active,
            broadcast_target: data.broadcast.broadcast_target || 'all',
          });
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/broadcast', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      setMsg(data.success ? '✅ تم نشر وتعديل الإعلان بنجاح!' : '❌ حدث خطأ أثناء الحفظ');
      setTimeout(() => setMsg(''), 4000);
    } catch {
      setMsg('❌ خطأ في الاتصال بالخادم');
      setTimeout(() => setMsg(''), 4000);
    }
  };

  if (loading) {
    return (
      <div style={{ padding: 30, textAlign: 'center', color: '#d4af37' }}>
        <h3>جاري تحميل إعدادات الإعلان...</h3>
      </div>
    );
  }

  return (
    <div>
      <h2 style={{ color: '#d4af37', marginBottom: 5 }}>📢 الإعلان العام والتعميم</h2>
      <p style={{ color: '#888', marginBottom: 25, fontSize: 13 }}>إنشاء إشعار أو ديالوغ منبثق يظهر تلقائياً لجميع المستخدمين أو فئات محددة منهم عند فتح لوحة التحكم.</p>

      {msg && (
        <div style={{
          padding: 14, marginBottom: 20, borderRadius: 12,
          background: msg.includes('✅') ? 'rgba(34,197,94,0.1)' : 'rgba(239,68,68,0.1)',
          color: msg.includes('✅') ? '#22c55e' : '#ef4444',
          textAlign: 'center', fontWeight: 700, fontSize: 15, border: `1px solid ${msg.includes('✅') ? '#22c55e' : '#ef4444'}`
        }}>
          {msg}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: 30 }}>
        {/* Form controls */}
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div style={{ background: '#111', border: '1px solid #222', borderRadius: 20, padding: 25 }}>
            <h3 style={{ color: '#d4af37', marginBottom: 20, fontSize: 16, borderBottom: '1px solid #222', paddingBottom: 10 }}>
              <i className="fas fa-edit" style={{ marginLeft: 8 }} /> إعدادات الإعلان العام
            </h3>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 15 }}>
              <div>
                <label style={{ color: '#aaa', fontSize: 13, display: 'block', marginBottom: 6 }}>عنوان الإشعار</label>
                <input
                  className="input-field"
                  value={form.broadcast_title}
                  onChange={e => setForm({ ...form, broadcast_title: e.target.value })}
                  placeholder="مثلاً: تنبيه صيانة، عرض خاص..."
                  required
                />
              </div>

              <div>
                <label style={{ color: '#aaa', fontSize: 13, display: 'block', marginBottom: 6 }}>نص الإعلان (يدعم السطور المتعددة)</label>
                <textarea
                  className="input-field"
                  rows={6}
                  value={form.broadcast_message}
                  onChange={e => setForm({ ...form, broadcast_message: e.target.value })}
                  placeholder="اكتب هنا محتوى الرسالة التي تريد أن يراها المستخدمون..."
                  style={{ minHeight: 120, resize: 'vertical', textAlign: 'right' }}
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 15 }}>
                <div>
                  <label style={{ color: '#aaa', fontSize: 13, display: 'block', marginBottom: 6 }}>الجمهور المستهدف</label>
                  <select
                    className="input-field"
                    value={form.broadcast_target}
                    onChange={e => setForm({ ...form, broadcast_target: e.target.value })}
                  >
                    <option value="all">الجميع (كل الحسابات)</option>
                    <option value="subscriber">المشتركين فقط</option>
                    <option value="agent">الوكلاء فقط</option>
                    <option value="employee">الموظفين فقط</option>
                  </select>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                  <label style={{ color: '#aaa', fontSize: 13, display: 'block', marginBottom: 8 }}>حالة الإشعار</label>
                  <label style={{ display: 'flex', alignItems: 'center', cursor: 'pointer', gap: 10 }}>
                    <input
                      type="checkbox"
                      checked={form.broadcast_active}
                      onChange={e => setForm({ ...form, broadcast_active: e.target.checked })}
                      style={{ width: 20, height: 20, accentColor: '#d4af37' }}
                    />
                    <span style={{ color: '#fff', fontSize: 14, fontWeight: 'bold' }}>تفعيل وظهور الإشعار فوراً</span>
                  </label>
                </div>
              </div>
            </div>
          </div>

          <button type="submit" className="btn-gold" style={{ padding: '15px 30px', border: 'none', borderRadius: 12, cursor: 'pointer', fontWeight: 900, fontSize: 16 }}>
            <i className="fas fa-bullhorn" style={{ marginLeft: 8 }} /> نشر وتعميم الإشعار ✅
          </button>
        </form>

        {/* Live Preview */}
        <div>
          <div style={{ background: '#111', border: '1px solid #222', borderRadius: 20, padding: 25, height: '100%' }}>
            <h3 style={{ color: '#d4af37', marginBottom: 20, fontSize: 16, borderBottom: '1px solid #222', paddingBottom: 10 }}>
              <i className="fas fa-eye" style={{ marginLeft: 8 }} /> معاينة الإعلان الحي
            </h3>

            <div style={{
              background: 'rgba(0,0,0,0.5)', border: '1px dashed #444', borderRadius: 15,
              padding: 30, display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 300
            }}>
              {form.broadcast_active ? (
                <div style={{
                  background: 'linear-gradient(145deg, #181818, #0a0a0a)',
                  border: '2px solid #d4af37', borderRadius: 20, padding: 25,
                  maxWidth: 380, width: '100%', boxShadow: '0 10px 40px rgba(0,0,0,0.8)',
                  position: 'relative', animation: 'fadeIn 0.3s ease-out'
                }}>
                  <div style={{
                    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                    borderBottom: '1px solid #333', paddingBottom: 12, marginBottom: 15
                  }}>
                    <h4 style={{ color: '#d4af37', margin: 0, fontSize: 16, fontWeight: 900 }}>{form.broadcast_title}</h4>
                    <span style={{ color: '#666', cursor: 'not-allowed', fontSize: 18 }}><i className="fas fa-times" /></span>
                  </div>
                  <div style={{
                    color: '#ddd', fontSize: 13, lineHeight: 1.6, whiteSpace: 'pre-line',
                    textAlign: 'right', marginBottom: 20
                  }}>
                    {form.broadcast_message}
                  </div>
                  <button
                    type="button"
                    style={{
                      width: '100%', padding: '10px 0', background: 'linear-gradient(45deg, #d4af37, #b08d4a)',
                      color: 'black', fontWeight: 900, border: 'none', borderRadius: 10, cursor: 'not-allowed'
                    }}
                  >
                    موافق، إغلاق الإشعار
                  </button>
                </div>
              ) : (
                <div style={{ color: '#666', textAlign: 'center', fontSize: 14 }}>
                  <i className="fas fa-eye-slash" style={{ fontSize: 40, marginBottom: 10, display: 'block' }} />
                  الإعلان معطل حالياً.<br />قم بتفعيل خيار "تفعيل وظهور الإشعار فوراً" لمشاهدة المعاينة.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
