'use client';

import { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Notification } from '@/lib/types';

export default function NotificationsDropdown() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fetchNotifs = () => {
      fetch('/api/notifications?unread=true')
        .then(res => res.json())
        .then(data => {
          setNotifications(data.notifications || []);
          setUnreadCount(data.notifications?.length || 0);
        })
        .catch(() => {});
    };
    fetchNotifs();
    const interval = setInterval(fetchNotifs, 10000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const handleClick = async (n: Notification) => {
    if (!n.is_read) {
      await fetch('/api/notifications/read', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: n.id }),
      });
      setUnreadCount(prev => Math.max(0, prev - 1));
      setNotifications(prev => prev.filter(x => x.id !== n.id));
    }
    setOpen(false);
    if (n.link) router.push(n.link);
  };

  const markAllRead = async () => {
    await fetch('/api/notifications/read', { method: 'POST', body: '{}' });
    setUnreadCount(0);
    setNotifications([]);
  };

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

  const typeIcon = (type: string) => {
    const icons: Record<string, string> = {
      message: 'fa-comment',
      payment_request: 'fa-hand-holding-usd',
      payment_approved: 'fa-check-circle',
      payment_rejected: 'fa-times-circle',
      payment: 'fa-money-bill-wave',
      info: 'fa-info-circle',
    };
    return icons[type] || 'fa-bell';
  };

  return (
    <div ref={ref} style={{ position: 'relative', display: 'inline-block' }}>
      <style>{`
        @keyframes bellShake {
          0%, 100% { transform: rotate(0deg); }
          15% { transform: rotate(18deg); }
          30% { transform: rotate(-14deg); }
          45% { transform: rotate(10deg); }
          60% { transform: rotate(-6deg); }
          75% { transform: rotate(2deg); }
        }
      `}</style>
      <button
        onClick={() => setOpen(!open)}
        style={{
          background: 'linear-gradient(135deg, #1a1a1a, #0a0a0a)',
          border: '1px solid #d4af37',
          borderRadius: 15,
          padding: '12px 20px',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          fontSize: 14,
          position: 'relative',
        }}
      >
        <i className="fas fa-bell" style={{
          color: '#d4af37',
          animation: unreadCount > 0 ? 'bellShake 0.6s ease-in-out infinite' : 'none',
          transformOrigin: 'top center',
        }} />
        <span style={{ color: '#888' }}>الإشعارات</span>
        <span style={{
          background: unreadCount > 0 ? '#ef4444' : '#22c55e',
          color: '#fff',
          borderRadius: 10,
          padding: '2px 9px',
          fontSize: 12,
          fontWeight: 900,
          minWidth: 22,
          textAlign: 'center',
        }}>
          {unreadCount}
        </span>
      </button>

      {open && (
        <div style={{
          position: 'absolute',
          top: '100%',
          left: 0,
          width: 400,
          maxWidth: '90vw',
          background: '#111',
          border: '1px solid #d4af37',
          borderRadius: 15,
          marginTop: 8,
          zIndex: 1000,
          boxShadow: '0 10px 40px rgba(0,0,0,0.5)',
          overflow: 'hidden',
        }}>
          <div style={{
            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            padding: '15px 20px', borderBottom: '1px solid #222',
          }}>
            <span style={{ color: '#d4af37', fontWeight: 700, fontSize: 14 }}>الإشعارات</span>
            {unreadCount > 0 && (
              <button
                onClick={markAllRead}
                style={{ background: 'none', border: 'none', color: '#888', cursor: 'pointer', fontSize: 12 }}
              >
                تحديد الكل كمقروء
              </button>
            )}
          </div>

          <div style={{ maxHeight: 400, overflowY: 'auto' }}>
            {notifications.length === 0 ? (
              <p style={{ color: '#666', textAlign: 'center', padding: 30, fontSize: 13 }}>لا توجد إشعارات جديدة</p>
            ) : (
              notifications.map(n => (
                <div
                  key={n.id}
                  onClick={() => handleClick(n)}
                  style={{
                    padding: '12px 20px',
                    borderBottom: '1px solid #1a1a1a',
                    cursor: 'pointer',
                    display: 'flex',
                    gap: 12,
                    alignItems: 'flex-start',
                    background: n.is_read ? 'transparent' : 'rgba(212,175,55,0.05)',
                    transition: '0.15s',
                  }}
                  onMouseEnter={e => (e.currentTarget.style.background = 'rgba(212,175,55,0.1)')}
                  onMouseLeave={e => (e.currentTarget.style.background = n.is_read ? 'transparent' : 'rgba(212,175,55,0.05)')}
                >
                  <i className={`fas ${typeIcon(n.type)}`} style={{ color: '#d4af37', marginTop: 2, fontSize: 14 }} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ color: '#fff', fontWeight: 700, fontSize: 13 }}>{n.title}</div>
                    <div style={{ color: '#888', fontSize: 12, marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {n.message}
                    </div>
                    <div style={{ color: '#555', fontSize: 10, marginTop: 3 }}>{timeAgo(n.created_at)}</div>
                  </div>
                  {!n.is_read && (
                    <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#d4af37', flexShrink: 0, marginTop: 6 }} />
                  )}
                </div>
              ))
            )}
          </div>

          <a
            href="/notifications"
            style={{
              display: 'block', textAlign: 'center', padding: '12px', color: '#d4af37',
              textDecoration: 'none', borderTop: '1px solid #222', fontSize: 13, fontWeight: 700,
            }}
          >
            عرض الكل
          </a>
        </div>
      )}
    </div>
  );
}
