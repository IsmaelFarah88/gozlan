'use client';

import { useEffect, useState } from 'react';
import { User } from '@/lib/types';

interface BroadcastConfig {
  broadcast_title: string;
  broadcast_message: string;
  broadcast_active: boolean;
  broadcast_target: string;
}

export default function BroadcastDialog() {
  const [user, setUser] = useState<User | null>(null);
  const [broadcast, setBroadcast] = useState<BroadcastConfig | null>(null);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    // 1. Fetch user to check role
    fetch('/api/auth/me')
      .then((res) => {
        if (res.ok) return res.json();
        return null;
      })
      .then((data) => {
        if (data && data.user) {
          setUser(data.user);
        }
      })
      .catch(() => {});

    // 2. Fetch broadcast config
    fetch('/api/broadcast')
      .then((res) => {
        if (res.ok) return res.json();
        return null;
      })
      .then((data) => {
        if (data && data.broadcast) {
          setBroadcast(data.broadcast);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!user || !broadcast) return;

    // Check if the broadcast is active
    if (!broadcast.broadcast_active || !broadcast.broadcast_message) {
      setIsOpen(false);
      return;
    }

    // Check if user is target audience
    const isTarget =
      broadcast.broadcast_target === 'all' ||
      broadcast.broadcast_target === user.role;

    if (!isTarget) {
      setIsOpen(false);
      return;
    }

    // Check if user already dismissed this specific announcement
    const dismissKey = `broadcast_dismissed_${user.id}_${encodeURIComponent(broadcast.broadcast_title)}`;
    const isDismissed = localStorage.getItem(dismissKey);

    if (isDismissed === 'true') {
      setIsOpen(false);
    } else {
      setIsOpen(true);
    }
  }, [user, broadcast]);

  const handleClose = () => {
    if (broadcast && user) {
      const dismissKey = `broadcast_dismissed_${user.id}_${encodeURIComponent(broadcast.broadcast_title)}`;
      localStorage.setItem(dismissKey, 'true');
    }
    setIsOpen(false);
  };

  if (!isOpen || !broadcast) return null;

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(0, 0, 0, 0.75)',
      backdropFilter: 'blur(8px)',
      WebkitBackdropFilter: 'blur(8px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 99999,
      padding: 20,
    }}>
      <div style={{
        background: 'linear-gradient(145deg, #181818, #0a0a0a)',
        border: '2px solid #d4af37',
        borderRadius: 25,
        padding: 30,
        maxWidth: 500,
        width: '100%',
        boxShadow: '0 20px 50px rgba(0, 0, 0, 0.8), 0 0 20px rgba(212, 175, 55, 0.1)',
        position: 'relative',
        animation: 'broadcast-popup-fade 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards',
      }}>
        {/* Style tag for animations */}
        <style dangerouslySetInnerHTML={{__html: `
          @keyframes broadcast-popup-fade {
            from {
              opacity: 0;
              transform: scale(0.9) translateY(20px);
            }
            to {
              opacity: 1;
              transform: scale(1) translateY(0);
            }
          }
        `}} />

        {/* Modal Header */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          borderBottom: '1px solid #2a2a2a',
          paddingBottom: 15,
          marginBottom: 20
        }}>
          <h3 style={{
            color: '#d4af37',
            margin: 0,
            fontSize: 18,
            fontWeight: 900,
            display: 'flex',
            alignItems: 'center',
            gap: 10
          }}>
            <span>{broadcast.broadcast_title}</span>
          </h3>
          <button
            onClick={handleClose}
            style={{
              background: 'none',
              border: 'none',
              color: '#888',
              cursor: 'pointer',
              fontSize: 20,
              padding: 5,
              transition: '0.2s',
            }}
            onMouseOver={(e) => (e.currentTarget.style.color = '#d4af37')}
            onMouseOut={(e) => (e.currentTarget.style.color = '#888')}
          >
            <i className="fas fa-times" />
          </button>
        </div>

        {/* Modal Body */}
        <div style={{
          color: '#ddd',
          fontSize: 15,
          lineHeight: 1.7,
          whiteSpace: 'pre-line',
          textAlign: 'right',
          marginBottom: 25,
          maxHeight: '60vh',
          overflowY: 'auto',
          paddingRight: 5
        }}>
          {broadcast.broadcast_message}
        </div>

        {/* Modal Footer */}
        <div>
          <button
            onClick={handleClose}
            style={{
              width: '100%',
              padding: '12px 0',
              background: 'linear-gradient(45deg, #d4af37, #b08d4a)',
              color: 'black',
              fontWeight: 900,
              border: 'none',
              borderRadius: 12,
              cursor: 'pointer',
              fontSize: 15,
              boxShadow: '0 4px 15px rgba(212, 175, 55, 0.2)',
              transition: '0.3s',
            }}
            onMouseOver={(e) => {
              e.currentTarget.style.transform = 'translateY(-2px)';
              e.currentTarget.style.boxShadow = '0 6px 20px rgba(212, 175, 55, 0.4)';
            }}
            onMouseOut={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = '0 4px 15px rgba(212, 175, 55, 0.2)';
            }}
          >
            موافق، إغلاق الإشعار
          </button>
        </div>
      </div>
    </div>
  );
}
