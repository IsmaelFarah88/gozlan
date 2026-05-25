'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Notification } from '@/lib/types';

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'الآن';
  if (mins < 60) return `منذ ${mins} د`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `منذ ${hours} س`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `منذ ${days} ي`;
  return new Date(dateStr).toLocaleDateString('ar-SA');
}

const typeIcon: Record<string, string> = {
  message: 'fa-comment',
  payment_request: 'fa-hand-holding-usd',
  payment_approved: 'fa-check-circle',
  payment_rejected: 'fa-times-circle',
  payment: 'fa-money-bill-wave',
  info: 'fa-info-circle',
};

const typeLabel: Record<string, string> = {
  message: 'رسالة جديدة',
  payment_request: 'طلب دفع',
  payment_approved: 'تمت الموافقة',
  payment_rejected: 'تم الرفض',
  payment: 'عملية دفع',
  info: 'إشعار',
};

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  const [filter, setFilter] = useState('unread');
  const router = useRouter();

  useEffect(() => {
    fetch('/api/auth/me')
      .then(res => res.json())
      .then(data => {
        if (!data.user) router.push('/login');
        setUser(data.user);
      });
  }, []);

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    const url = filter === 'unread' ? '/api/notifications?unread=true' : '/api/notifications';
    fetch(url)
      .then(res => res.json())
      .then(data => {
        setNotifications(data.notifications || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [user, filter]);

  const handleClick = async (n: Notification) => {
    if (!n.is_read) {
      await fetch('/api/notifications/read', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: n.id }),
      });
      setNotifications(prev => prev.map(x => x.id === n.id ? { ...x, is_read: true } : x));
    }
    if (n.link) router.push(n.link);
  };

  const markAllRead = async () => {
    await fetch('/api/notifications/read', { method: 'POST', body: '{}' });
    setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
  };

  if (!user) return null;

  return (
    <div style={{ maxWidth: 700, margin: '0 auto', padding: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <h1 style={{ color: '#d4af37', fontSize: 22, fontWeight: 900, margin: 0 }}>
          <i className="fas fa-bell" /> الإشعارات
        </h1>
        <div style={{ display: 'flex', gap: 8 }}>
          {['unread', 'all'].map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              style={{
                padding: '6px 16px', borderRadius: 10, border: 'none', cursor: 'pointer', fontWeight: 700, fontSize: 12,
                background: filter === f ? '#d4af37' : '#222',
                color: filter === f ? '#000' : '#888',
              }}
            >
              {f === 'unread' ? 'غير مقروءة' : 'الكل'}
            </button>
          ))}
        </div>
      </div>

      {notifications.some(n => !n.is_read) && (
        <button
          onClick={markAllRead}
          style={{
            marginBottom: 15, padding: '8px 16px', background: '#222',
            border: '1px solid #333', borderRadius: 10, color: '#888', cursor: 'pointer', fontSize: 12,
          }}
        >
          <i className="fas fa-check-double" /> تحديد الكل كمقروء
        </button>
      )}

      {loading ? (
        <p style={{ color: '#666', textAlign: 'center', padding: 40 }}>جاري التحميل...</p>
      ) : notifications.length === 0 ? (
        <div style={{ textAlign: 'center', padding: 60, color: '#666' }}>
          <i className="fas fa-bell-slash" style={{ fontSize: 50, color: '#333', marginBottom: 15 }} />
          <p>لا توجد إشعارات{filter === 'unread' ? ' جديدة' : ''}</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: 10 }}>
          {notifications.map(n => (
            <div
              key={n.id}
              onClick={() => handleClick(n)}
              style={{
                display: 'flex', gap: 15, alignItems: 'flex-start',
                padding: '15px 20px',
                background: n.is_read ? '#111' : 'rgba(212,175,55,0.08)',
                border: `1px solid ${n.is_read ? '#222' : '#d4af37'}`,
                borderRadius: 15,
                cursor: 'pointer',
                transition: '0.15s',
              }}
              onMouseEnter={e => { e.currentTarget.style.background = 'rgba(212,175,55,0.15)'; }}
              onMouseLeave={e => { e.currentTarget.style.background = n.is_read ? '#111' : 'rgba(212,175,55,0.08)'; }}
            >
              <div style={{
                width: 40, height: 40, borderRadius: '50%',
                background: 'rgba(212,175,55,0.15)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                flexShrink: 0,
              }}>
                <i className={`fas ${typeIcon[n.type] || 'fa-bell'}`} style={{ color: '#d4af37', fontSize: 16 }} />
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ color: '#d4af37', fontWeight: 700, fontSize: 13 }}>
                    {typeLabel[n.type] || n.title}
                  </span>
                  <span style={{ color: '#555', fontSize: 11 }}>{timeAgo(n.created_at)}</span>
                </div>
                <div style={{ color: '#aaa', fontSize: 13, marginTop: 4 }}>{n.title}</div>
                <div style={{ color: '#777', fontSize: 12, marginTop: 2 }}>{n.message}</div>
              </div>
              {!n.is_read && (
                <div style={{ width: 10, height: 10, borderRadius: '50%', background: '#d4af37', flexShrink: 0, marginTop: 4 }} />
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
