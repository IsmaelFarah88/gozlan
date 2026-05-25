'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';

export default function HotspotPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const serverId = Number(searchParams.get('server_id'));

  const [servers, setServers] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [active, setActive] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'users' | 'active'>('active');
  const [showForm, setShowForm] = useState(false);
  const [result, setResult] = useState('');
  const [form, setForm] = useState({ name: '', password: '', profile: 'default', mac_address: '', comment: '', limit_uptime: '' });

  const loadServers = async () => {
    const res = await fetch('/api/mikrotik/servers');
    const data = await res.json();
    setServers(data.servers || []);
  };

  const loadData = async (sid: number) => {
    setLoading(true);
    const [uRes, aRes] = await Promise.all([
      fetch(`/api/mikrotik/hotspot?server_id=${sid}`),
      fetch(`/api/mikrotik/hotspot/active?server_id=${sid}`),
    ]);
    const uData = await uRes.json();
    const aData = await aRes.json();
    setUsers(uData.users || []);
    setActive(aData.sessions || []);
    setLoading(false);
  };

  useEffect(() => { loadServers(); }, []);
  useEffect(() => {
    if (serverId) loadData(serverId);
    else setLoading(false);
  }, [serverId]);

  const handleAdd = async () => {
    if (!form.name || !form.password) return alert('يرجى تعبئة الحقول المطلوبة');
    const res = await fetch('/api/mikrotik/hotspot', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ server_id: serverId, ...form }),
    });
    const data = await res.json();
    if (data.success) {
      setResult('✅ تمت الإضافة');
      setShowForm(false);
      setForm({ name: '', password: '', profile: 'default', mac_address: '', comment: '', limit_uptime: '' });
      loadData(serverId);
    } else alert(data.error || 'حدث خطأ');
  };

  const handleDelete = async (id: string) => {
    if (!confirm('هل تريد حذف هذا المستخدم؟')) return;
    await fetch(`/api/mikrotik/hotspot?server_id=${serverId}&id=${id}`, { method: 'DELETE' });
    loadData(serverId);
  };

  const handleToggle = async (user: any) => {
    const newDisabled = user.disabled === 'true' ? 'no' : 'yes';
    await fetch('/api/mikrotik/hotspot', {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ server_id: serverId, id: user['.id'] || user.id, disabled: newDisabled }),
    });
    loadData(serverId);
  };

  const handleDisconnect = async (id: string) => {
    await fetch(`/api/mikrotik/hotspot/active?server_id=${serverId}&id=${id}`, { method: 'DELETE' });
    loadData(serverId);
  };

  const currentServer = servers.find(s => s.id === serverId);

  if (!serverId) {
    return (
      <div style={{ textAlign: 'center', padding: 60 }}>
        <h1 style={{ color: '#d4af37', marginBottom: 20 }}>إدارة Hotspot</h1>
        <p style={{ color: '#888', marginBottom: 25 }}>اختر سيرفراً لإدارة hotspot</p>
        <div style={{ display: 'grid', gap: 15, maxWidth: 500, margin: '0 auto' }}>
          {servers.filter(s => s.type === 'both' || s.type === 'hotspot').map(s => (
            <button key={s.id} onClick={() => router.push(`/admin/mikrotik/hotspot?server_id=${s.id}`)} style={{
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
            <i className="fas fa-wifi" /> إدارة Hotspot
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
        <button onClick={() => setTab('users')} style={{
          padding: '10px 20px', border: 'none', borderRadius: 10, cursor: 'pointer', fontWeight: 700,
          background: tab === 'users' ? '#d4af37' : '#222',
          color: tab === 'users' ? '#000' : '#888',
        }}><i className="fas fa-users" /> مستخدمي Hotspot ({users.length})</button>
        {tab === 'users' && (
          <button onClick={() => setShowForm(!showForm)} style={{
            padding: '10px 20px', background: showForm ? '#ef4444' : '#22c55e', color: '#fff', border: 'none', borderRadius: 10, cursor: 'pointer', fontWeight: 700,
          }}>
            <i className={`fas fa-${showForm ? 'times' : 'plus'}`} /> {showForm ? 'إلغاء' : 'إضافة مستخدم'}
          </button>
        )}
      </div>

      {showForm && (
        <div style={{ background: '#111', borderRadius: 15, border: '1px solid #333', padding: 20, marginBottom: 20 }}>
          <h3 style={{ color: '#d4af37', margin: '0 0 15px 0' }}>إضافة مستخدم Hotspot</h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 15 }}>
            <div>
              <label style={{ display: 'block', color: '#888', fontSize: 13, marginBottom: 5 }}>اسم المستخدم *</label>
              <input value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} style={{ width: '100%', padding: 10, borderRadius: 10, border: '1px solid #333', background: '#0c0c0c', color: '#fff' }} />
            </div>
            <div>
              <label style={{ display: 'block', color: '#888', fontSize: 13, marginBottom: 5 }}>كلمة المرور *</label>
              <input value={form.password} onChange={e => setForm(p => ({ ...p, password: e.target.value }))} style={{ width: '100%', padding: 10, borderRadius: 10, border: '1px solid #333', background: '#0c0c0c', color: '#fff' }} />
            </div>
            <div>
              <label style={{ display: 'block', color: '#888', fontSize: 13, marginBottom: 5 }}>البروفايل</label>
              <input value={form.profile} onChange={e => setForm(p => ({ ...p, profile: e.target.value }))} placeholder="default" style={{ width: '100%', padding: 10, borderRadius: 10, border: '1px solid #333', background: '#0c0c0c', color: '#fff' }} />
            </div>
            <div>
              <label style={{ display: 'block', color: '#888', fontSize: 13, marginBottom: 5 }}>عنوان MAC</label>
              <input value={form.mac_address} onChange={e => setForm(p => ({ ...p, mac_address: e.target.value }))} placeholder="00:00:00:00:00:00" style={{ width: '100%', padding: 10, borderRadius: 10, border: '1px solid #333', background: '#0c0c0c', color: '#fff' }} />
            </div>
            <div>
              <label style={{ display: 'block', color: '#888', fontSize: 13, marginBottom: 5 }}>حد المدة</label>
              <input value={form.limit_uptime} onChange={e => setForm(p => ({ ...p, limit_uptime: e.target.value }))} placeholder="1d/1h:30m" style={{ width: '100%', padding: 10, borderRadius: 10, border: '1px solid #333', background: '#0c0c0c', color: '#fff' }} />
            </div>
            <div>
              <label style={{ display: 'block', color: '#888', fontSize: 13, marginBottom: 5 }}>الملاحظات</label>
              <input value={form.comment} onChange={e => setForm(p => ({ ...p, comment: e.target.value }))} style={{ width: '100%', padding: 10, borderRadius: 10, border: '1px solid #333', background: '#0c0c0c', color: '#fff' }} />
            </div>
          </div>
          <button onClick={handleAdd} style={{ marginTop: 15, padding: '10px 25px', background: '#d4af37', color: '#000', border: 'none', borderRadius: 10, cursor: 'pointer', fontWeight: 700 }}>
            <i className="fas fa-plus" /> إضافة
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
                <th>المستخدم</th>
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
            <i className="fas fa-users" /> مستخدمي Hotspot ({users.length})
          </div>
          <table className="data-table" style={{ fontSize: 13 }}>
            <thead>
              <tr>
                <th>المستخدم</th>
                <th>البروفايل</th>
                <th>MAC</th>
                <th>الملاحظات</th>
                <th>الحالة</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {users.map((u, i) => (
                <tr key={i}>
                  <td style={{ color: '#d4af37', fontWeight: 700 }}>{u.name}</td>
                  <td style={{ color: '#22c55e' }}>{u.profile || '-'}</td>
                  <td style={{ fontFamily: 'monospace', color: '#888', fontSize: 11 }}>{u['mac-address'] || '-'}</td>
                  <td style={{ color: '#888' }}>{u.comment || '-'}</td>
                  <td>
                    <span style={{ padding: '2px 8px', borderRadius: 6, fontSize: 11, background: u.disabled === 'true' ? 'rgba(239,68,68,0.2)' : 'rgba(34,197,94,0.2)', color: u.disabled === 'true' ? '#ef4444' : '#22c55e' }}>
                      {u.disabled === 'true' ? 'موقف' : 'فعال'}
                    </span>
                  </td>
                  <td>
                    <button onClick={() => handleToggle(u)} style={{ padding: '4px 10px', background: u.disabled === 'true' ? '#22c55e' : '#f59e0b', color: '#fff', border: 'none', borderRadius: 6, cursor: 'pointer', fontSize: 11, marginLeft: 5 }}>
                      <i className={`fas fa-${u.disabled === 'true' ? 'play' : 'pause'}`} />
                    </button>
                    <button onClick={() => handleDelete(u['.id'] || u.id)} style={{ padding: '4px 10px', background: '#ef4444', color: '#fff', border: 'none', borderRadius: 6, cursor: 'pointer', fontSize: 11 }}>
                      <i className="fas fa-trash" />
                    </button>
                  </td>
                </tr>
              ))}
              {users.length === 0 && (
                <tr><td colSpan={6} style={{ textAlign: 'center', color: '#666', padding: 30 }}>لا يوجد مستخدمين Hotspot</td></tr>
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
