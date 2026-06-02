'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

export default function AdminMikroTik() {
  const [servers, setServers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [result, setResult] = useState('');

  useEffect(() => {
    fetch('/api/mikrotik')
      .then(r => r.json())
      .then(data => { setServers(data.servers || []); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div style={{ textAlign: 'center', color: '#666', padding: 60, fontSize: 18 }}>
        جاري تحميل معلومات السيرفرات...
      </div>
    );
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 25 }}>
        <h1 style={{ fontSize: 22, fontWeight: 900, color: '#d4af37', margin: 0 }}>إدارة السيرفرات</h1>
        <div style={{ display: 'flex', gap: 10 }}>
          <Link href="/admin/mikrotik/servers" style={{
            padding: '10px 20px', background: '#d4af37', color: '#000', borderRadius: 12,
            textDecoration: 'none', fontWeight: 700, fontSize: 14,
          }}>
            <i className="fas fa-plus" /> إدارة السيرفرات
          </Link>
        </div>
      </div>

      {result && (
        <div style={{
          padding: 12, marginBottom: 15, borderRadius: 10,
          background: result.includes('✅') ? 'rgba(34,197,94,0.1)' : 'rgba(239,68,68,0.1)',
          color: result.includes('✅') ? '#22c55e' : '#ef4444',
          textAlign: 'center', fontWeight: 700, fontSize: 14,
        }}>{result}</div>
      )}

      {servers.length === 0 && (
        <div style={{ background: '#111', borderRadius: 15, border: '1px solid #333', padding: 50, textAlign: 'center' }}>
          <i className="fas fa-server" style={{ fontSize: 48, color: '#666', marginBottom: 15 }} />
          <div style={{ color: '#888', fontSize: 16, marginBottom: 15 }}>لا يوجد سيرفرات ميكروتك بعد</div>
          <Link href="/admin/mikrotik/servers" style={{
            padding: '10px 20px', background: '#d4af37', color: '#000', borderRadius: 12,
            textDecoration: 'none', fontWeight: 700, fontSize: 14,
          }}>
            <i className="fas fa-plus" /> إضافة سيرفر
          </Link>
        </div>
      )}

      <div style={{ display: 'grid', gap: 20 }}>
        {servers.map(server => {
          const isOnline = server.connection?.success;
          return (
            <div key={server.id} className="flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center" style={{
              background: '#111', borderRadius: 15, border: `1px solid ${isOnline ? '#22c55e' : '#ef4444'}`,
              padding: 20,
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 15 }}>
                <i className="fas fa-server" style={{ fontSize: 32, color: isOnline ? '#22c55e' : '#ef4444' }} />
                <div>
                  <div style={{ color: '#d4af37', fontWeight: 800, fontSize: 16 }}>{server.name}</div>
                  <div style={{ color: '#888', fontSize: 12 }}>{server.host}:{server.port || 8728}</div>
                  <div style={{ display: 'flex', gap: 8, marginTop: 5 }}>
                    <span style={{
                      padding: '2px 8px', borderRadius: 6, fontSize: 11,
                      background: isOnline ? 'rgba(34,197,94,0.2)' : 'rgba(239,68,68,0.2)',
                      color: isOnline ? '#22c55e' : '#ef4444',
                    }}>
                      {isOnline ? '🟢 متصل' : '🔴 غير متصل'}
                    </span>
                    {server.type === 'both' ? (
                      <>
                        <span style={{ padding: '2px 8px', borderRadius: 6, fontSize: 11, background: 'rgba(59,130,246,0.2)', color: '#3b82f6' }}>PPPoE</span>
                        <span style={{ padding: '2px 8px', borderRadius: 6, fontSize: 11, background: 'rgba(245,158,11,0.2)', color: '#f59e0b' }}>Hotspot</span>
                      </>
                    ) : (
                      <span style={{
                        padding: '2px 8px', borderRadius: 6, fontSize: 11,
                        background: server.type === 'pppoe' ? 'rgba(59,130,246,0.2)' : 'rgba(245,158,11,0.2)',
                        color: server.type === 'pppoe' ? '#3b82f6' : '#f59e0b',
                      }}>
                        {server.type === 'pppoe' ? 'PPPoE' : 'Hotspot'}
                      </span>
                    )}
                    <span style={{ color: '#888', fontSize: 11 }}>{server.location}</span>
                  </div>
                  {server.connection?.identity && (
                    <div style={{ color: '#22c55e', fontSize: 11, marginTop: 3 }}>{server.connection.identity}</div>
                  )}
                  {server.connection?.error && (
                    <div style={{ color: '#ef4444', fontSize: 11, marginTop: 3 }}>{server.connection.error}</div>
                  )}
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 15 }}>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: 28, fontWeight: 900, color: '#d4af37' }}>{server.active_count ?? '?'}</div>
                  <div style={{ color: '#888', fontSize: 11 }}>متصل الآن</div>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {(server.type === 'both' || server.type === 'pppoe') && (
                    <Link href={`/admin/mikrotik/pppoe?server_id=${server.id}`} style={{
                      padding: '8px 15px', background: '#1a1a2e', color: '#3b82f6', borderRadius: 10,
                      textDecoration: 'none', fontSize: 12, fontWeight: 700, textAlign: 'center',
                      border: '1px solid #3b82f6',
                    }}>
                      <i className="fas fa-network-wired" /> PPPoE
                    </Link>
                  )}
                  {(server.type === 'both' || server.type === 'hotspot') && (
                    <Link href={`/admin/mikrotik/hotspot?server_id=${server.id}`} style={{
                      padding: '8px 15px', background: '#1a1a0e', color: '#f59e0b', borderRadius: 10,
                      textDecoration: 'none', fontSize: 12, fontWeight: 700, textAlign: 'center',
                      border: '1px solid #f59e0b',
                    }}>
                      <i className="fas fa-wifi" /> Hotspot
                    </Link>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex flex-col sm:flex-row gap-3 mt-[25px]">
        <button onClick={async () => {
          setResult('جاري الفصل...');
          const res = await fetch('/api/mikrotik/disconnect', { method: 'POST' });
          const data = await res.json();
          setResult(data.message || (data.success ? '✅ تم الفصل بنجاح' : '❌ فشل'));
        }} style={{
          padding: '12px 25px', background: '#ef4444', color: '#fff', border: 'none',
          borderRadius: 12, cursor: 'pointer', fontWeight: 700, fontSize: 14,
        }}>
          <i className="fas fa-plug-circle-xmark" /> فصل المنتهيين (كل السيرفرات)
        </button>
        <button onClick={async () => {
          setResult('جاري السحب...');
          const res = await fetch('/api/mikrotik/sync', { method: 'POST' });
          const data = await res.json();
          setResult(data.message || (data.success ? '✅ تم سحب البيانات' : '❌ فشل'));
        }} style={{
          padding: '12px 25px', background: '#3b82f6', color: '#fff', border: 'none',
          borderRadius: 12, cursor: 'pointer', fontWeight: 700, fontSize: 14,
        }}>
          <i className="fas fa-sync" /> سحب البيانات
        </button>
      </div>
    </div>
  );
}
