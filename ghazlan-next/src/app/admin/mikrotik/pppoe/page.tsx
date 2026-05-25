'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';

export default function PppoePage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const serverId = Number(searchParams.get('server_id'));

  const [servers, setServers] = useState<any[]>([]);
  const [secrets, setSecrets] = useState<any[]>([]);
  const [active, setActive] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'secrets' | 'active'>('active');
  const [showForm, setShowForm] = useState(false);
  const [result, setResult] = useState('');
  const [form, setForm] = useState({ name: '', password: '', fullname: '', phone: '', service: 'pppoe', profile: 'default', comment: '', disabled: 'no' });

  const loadServers = async () => {
    const res = await fetch('/api/mikrotik/servers');
    const data = await res.json();
    setServers(data.servers || []);
  };

  const loadData = async (sid: number) => {
    setLoading(true);
    const [sRes, aRes] = await Promise.all([
      fetch(`/api/mikrotik/pppoe?server_id=${sid}`),
      fetch(`/api/mikrotik/pppoe/active?server_id=${sid}`),
    ]);
    const sData = await sRes.json();
    const aData = await aRes.json();
    setSecrets(sData.secrets || []);
    setActive(aData.sessions || []);
    setLoading(false);
  };

  useEffect(() => { loadServers(); }, []);

  useEffect(() => {
    if (serverId) { loadData(serverId); }
    else setLoading(false);
  }, [serverId]);

  const handleAdd = async () => {
    if (!form.name || !form.password) return alert('يرجى تعبئة الحقول المطلوبة');

    // 1. Add to MikroTik
    const mtRes = await fetch('/api/mikrotik/pppoe', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ server_id: serverId, name: form.name, password: form.password, service: form.service, profile: form.profile, comment: form.comment, disabled: form.disabled }),
    });
    const mtData = await mtRes.json();

    // 2. Add to local subscribers DB
    const expiryDate = new Date();
    expiryDate.setDate(expiryDate.getDate() + 30);
    const subRes = await fetch('/api/subscribers', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: form.name,
        password: form.password,
        fullname: form.fullname || form.comment || form.name,
        phone: form.phone || '',
        plan_name: form.profile || '8M',
        price: 30000,
        expiry_date: expiryDate.toISOString().split('T')[0],
        status: 'active',
        notes: `مضاف من صفحة PPPoE - السيرفر: ${currentServer?.name || ''}`,
        server_id: serverId,
      }),
    });
    const subData = await subRes.json();

    const msgs: string[] = [];
    if (mtData.success) msgs.push('✔ الميكروتك');
    else msgs.push(`✘ الميكروتك: ${mtData.error}`);
    if (subData.success) msgs.push('✔ قاعدة البيانات');
    else msgs.push(`✘ قاعدة البيانات: ${subData.error}`);

    setResult(`✅ تمت الإضافة\n${msgs.join('\n')}`);
    setShowForm(false);
    setForm({ name: '', password: '', fullname: '', phone: '', service: 'pppoe', profile: 'default', comment: '', disabled: 'no' });
    loadData(serverId);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('هل تريد حذف هذا المستخدم؟')) return;
    await fetch(`/api/mikrotik/pppoe?server_id=${serverId}&id=${id}`, { method: 'DELETE' });
    loadData(serverId);
  };

  const handleToggle = async (secret: any) => {
    const newDisabled = secret.disabled === 'true' ? 'no' : 'yes';
    await fetch('/api/mikrotik/pppoe', {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ server_id: serverId, id: secret['.id'] || secret.id, disabled: newDisabled }),
    });
    loadData(serverId);
  };

  const handleDisconnect = async (id: string) => {
    await fetch(`/api/mikrotik/pppoe/active?server_id=${serverId}&id=${id}`, { method: 'DELETE' });
    loadData(serverId);
  };

  const currentServer = servers.find(s => s.id === serverId);

  if (!serverId) {
    return (
      <div style={{ textAlign: 'center', padding: 60 }}>
        <h1 style={{ color: '#d4af37', marginBottom: 20 }}>إدارة PPPoE</h1>
        <p style={{ color: '#888', marginBottom: 25 }}>اختر سيرفراً لإدارة اتصالات PPPoE</p>
        <div style={{ display: 'grid', gap: 15, maxWidth: 500, margin: '0 auto' }}>
          {servers.filter(s => s.type === 'both' || s.type === 'pppoe').map(s => (
            <button key={s.id} onClick={() => router.push(`/admin/mikrotik/pppoe?server_id=${s.id}`)} style={{
              padding: '15px 25px', background: '#111', borderRadius: 15,
              border: '1px solid #333', color: '#d4af37', cursor: 'pointer',
              fontSize: 16, fontWeight: 700, textAlign: 'right',
            }}>
              <i className="fas fa-server" /> {s.name}
              <span style={{ color: '#888', fontSize: 12, marginRight: 10 }}>{s.host}</span>
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 900, color: '#d4af37', margin: 0 }}>
            <i className="fas fa-network-wired" /> إدارة PPPoE
          </h1>
          <div style={{ color: '#888', fontSize: 14 }}>{currentServer?.name} ({currentServer?.host})</div>
        </div>
        <button onClick={() => router.push('/admin/mikrotik')} style={{
          padding: '8px 15px', background: '#333', color: '#fff', border: 'none', borderRadius: 10, cursor: 'pointer', fontSize: 13,
        }}>
          <i className="fas fa-arrow-right" /> رجوع
        </button>
      </div>

      {result && (
        <div style={{ padding: 10, marginBottom: 15, borderRadius: 10, background: result.includes('✅') ? 'rgba(34,197,94,0.1)' : 'rgba(239,68,68,0.1)', color: result.includes('✅') ? '#22c55e' : '#ef4444', textAlign: 'center', fontWeight: 700 }}>{result}</div>
      )}

      <div style={{ display: 'flex', gap: 10, marginBottom: 20 }}>
        <button onClick={() => setTab('active')} style={{
          padding: '10px 20px', border: 'none', borderRadius: 10, cursor: 'pointer', fontWeight: 700,
          background: tab === 'active' ? '#d4af37' : '#222',
          color: tab === 'active' ? '#000' : '#888',
        }}><i className="fas fa-wifi" /> المتصلون حالياً ({active.length})</button>
        <button onClick={() => setTab('secrets')} style={{
          padding: '10px 20px', border: 'none', borderRadius: 10, cursor: 'pointer', fontWeight: 700,
          background: tab === 'secrets' ? '#d4af37' : '#222',
          color: tab === 'secrets' ? '#000' : '#888',
        }}><i className="fas fa-key" /> حسابات PPP ({secrets.length})</button>
        {tab === 'secrets' && (
          <button onClick={() => setShowForm(!showForm)} style={{
            padding: '10px 20px', background: showForm ? '#ef4444' : '#22c55e', color: '#fff', border: 'none', borderRadius: 10, cursor: 'pointer', fontWeight: 700,
          }}>
            <i className={`fas fa-${showForm ? 'times' : 'plus'}`} /> {showForm ? 'إلغاء' : 'إضافة مستخدم'}
          </button>
        )}
      </div>

      {showForm && (
        <div style={{ background: '#111', borderRadius: 15, border: '1px solid #333', padding: 20, marginBottom: 20 }}>
          <h3 style={{ color: '#d4af37', margin: '0 0 15px 0' }}>إضافة حساب PPP</h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
            <div>
              <label style={{ display: 'block', color: '#888', fontSize: 13, marginBottom: 5 }}>اسم المستخدم *</label>
              <input value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} style={{ width: '100%', padding: 10, borderRadius: 10, border: '1px solid #333', background: '#0c0c0c', color: '#fff' }} />
            </div>
            <div>
              <label style={{ display: 'block', color: '#888', fontSize: 13, marginBottom: 5 }}>كلمة المرور *</label>
              <input value={form.password} onChange={e => setForm(p => ({ ...p, password: e.target.value }))} style={{ width: '100%', padding: 10, borderRadius: 10, border: '1px solid #333', background: '#0c0c0c', color: '#fff' }} />
            </div>
            <div>
              <label style={{ display: 'block', color: '#888', fontSize: 13, marginBottom: 5 }}>الاسم الكامل</label>
              <input value={form.fullname} onChange={e => setForm(p => ({ ...p, fullname: e.target.value }))} placeholder="الاسم الرباعي" style={{ width: '100%', padding: 10, borderRadius: 10, border: '1px solid #333', background: '#0c0c0c', color: '#fff' }} />
            </div>
            <div>
              <label style={{ display: 'block', color: '#888', fontSize: 13, marginBottom: 5 }}>رقم الهاتف</label>
              <input value={form.phone} onChange={e => setForm(p => ({ ...p, phone: e.target.value }))} placeholder="09xxxxxxxx" style={{ width: '100%', padding: 10, borderRadius: 10, border: '1px solid #333', background: '#0c0c0c', color: '#fff' }} />
            </div>
            <div>
              <label style={{ display: 'block', color: '#888', fontSize: 13, marginBottom: 5 }}>البروفايل</label>
              <input value={form.profile} onChange={e => setForm(p => ({ ...p, profile: e.target.value }))} placeholder="default" style={{ width: '100%', padding: 10, borderRadius: 10, border: '1px solid #333', background: '#0c0c0c', color: '#fff' }} />
            </div>
            <div>
              <label style={{ display: 'block', color: '#888', fontSize: 13, marginBottom: 5 }}>الخدمة</label>
              <select value={form.service} onChange={e => setForm(p => ({ ...p, service: e.target.value }))} style={{ width: '100%', padding: 10, borderRadius: 10, border: '1px solid #333', background: '#0c0c0c', color: '#fff' }}>
                <option value="pppoe">PPPoE</option>
                <option value="pptp">PPTP</option>
                <option value="l2tp">L2TP</option>
                <option value="ovpn">OVPN</option>
                <option value="sstp">SSTP</option>
                <option value="any">Any</option>
              </select>
            </div>
            <div style={{ gridColumn: 'span 3' }}>
              <label style={{ display: 'block', color: '#888', fontSize: 13, marginBottom: 5 }}>ملاحظات (comment)</label>
              <input value={form.comment} onChange={e => setForm(p => ({ ...p, comment: e.target.value }))} style={{ width: '100%', padding: 10, borderRadius: 10, border: '1px solid #333', background: '#0c0c0c', color: '#fff' }} />
            </div>
          </div>
          <button onClick={handleAdd} style={{ marginTop: 15, padding: '10px 25px', background: '#d4af37', color: '#000', border: 'none', borderRadius: 10, cursor: 'pointer', fontWeight: 700 }}>
            <i className="fas fa-plus" /> إضافة (سيرفر + قاعدة بيانات)
          </button>
        </div>
      )}

      {loading ? (
        <div style={{ textAlign: 'center', color: '#666', padding: 40 }}>جاري التحميل...</div>
      ) : tab === 'active' ? (
        <div style={{ background: '#111', borderRadius: 15, border: '1px solid #333', overflow: 'hidden' }}>
          <div style={{ background: '#222', padding: '12px 20px', color: '#d4af37', fontWeight: 700 }}>
            <i className="fas fa-wifi" /> المتصلون حالياً ({active.length})
          </div>
          <table className="data-table" style={{ fontSize: 13 }}>
            <thead>
              <tr>
                <th>المشترك</th>
                <th>IP</th>
                <th>التحميل ⬇️</th>
                <th>الرفع ⬆️</th>
                <th>المدة</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {active.map((u, i) => (
                <tr key={i}>
                  <td style={{ color: '#d4af37', fontWeight: 700 }}>{u.name}</td>
                  <td style={{ color: '#3b82f6', fontSize: 11 }}>{u.address}</td>
                  <td style={{ color: '#22c55e' }}>{formatBytes(u.bytes_out)}</td>
                  <td style={{ color: '#ef4444' }}>{formatBytes(u.bytes_in)}</td>
                  <td style={{ color: '#888', fontSize: 11 }}>{u.uptime}</td>
                  <td>
                    <button onClick={() => handleDisconnect(u['.id'])} style={{ padding: '4px 10px', background: '#ef4444', color: '#fff', border: 'none', borderRadius: 6, cursor: 'pointer', fontSize: 11 }}>
                      <i className="fas fa-times" /> فصل
                    </button>
                  </td>
                </tr>
              ))}
              {active.length === 0 && (
                <tr><td colSpan={6} style={{ textAlign: 'center', color: '#666', padding: 30 }}>لا يوجد متصلين</td></tr>
              )}
            </tbody>
          </table>
        </div>
      ) : (
        <div style={{ background: '#111', borderRadius: 15, border: '1px solid #333', overflow: 'hidden' }}>
          <div style={{ background: '#222', padding: '12px 20px', color: '#d4af37', fontWeight: 700 }}>
            <i className="fas fa-key" /> حسابات PPP ({secrets.length})
          </div>
          <table className="data-table" style={{ fontSize: 13 }}>
            <thead>
              <tr>
                <th>المستخدم</th>
                <th>البروفايل</th>
                <th>الخدمة</th>
                <th>ملاحظات</th>
                <th>الحالة</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {secrets.map((s, i) => (
                <tr key={i}>
                  <td style={{ color: '#d4af37', fontWeight: 700 }}>{s.name}</td>
                  <td style={{ color: '#22c55e' }}>{s.profile || '-'}</td>
                  <td style={{ color: '#3b82f6' }}>{s.service || '-'}</td>
                  <td style={{ color: '#888' }}>{s.comment || '-'}</td>
                  <td>
                    <span style={{ padding: '2px 8px', borderRadius: 6, fontSize: 11, background: s.disabled === 'true' ? 'rgba(239,68,68,0.2)' : 'rgba(34,197,94,0.2)', color: s.disabled === 'true' ? '#ef4444' : '#22c55e' }}>
                      {s.disabled === 'true' ? 'موقف' : 'فعال'}
                    </span>
                  </td>
                  <td>
                    <button onClick={() => handleToggle(s)} style={{ padding: '4px 10px', background: s.disabled === 'true' ? '#22c55e' : '#f59e0b', color: '#fff', border: 'none', borderRadius: 6, cursor: 'pointer', fontSize: 11, marginLeft: 5 }}>
                      <i className={`fas fa-${s.disabled === 'true' ? 'play' : 'pause'}`} />
                    </button>
                    <button onClick={() => handleDelete(s['.id'] || s.id)} style={{ padding: '4px 10px', background: '#ef4444', color: '#fff', border: 'none', borderRadius: 6, cursor: 'pointer', fontSize: 11 }}>
                      <i className="fas fa-trash" />
                    </button>
                  </td>
                </tr>
              ))}
              {secrets.length === 0 && (
                <tr><td colSpan={6} style={{ textAlign: 'center', color: '#666', padding: 30 }}>لا توجد حسابات PPP</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function formatBytes(bytes: number) {
  if (!bytes || bytes === 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const idx = Math.floor(Math.log(bytes) / Math.log(1024));
  return (bytes / Math.pow(1024, idx)).toFixed(1) + ' ' + units[idx];
}
