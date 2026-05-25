'use client';

import { useEffect, useState } from 'react';
import { User } from '@/lib/types';

interface BroadcastConfig {
  broadcast_title: string;
  broadcast_message: string;
  broadcast_active: boolean;
  broadcast_target: string;
}

interface BroadcastTickerProps {
  user: User;
}

export default function BroadcastTicker({ user }: BroadcastTickerProps) {
  const [broadcast, setBroadcast] = useState<BroadcastConfig | null>(null);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (!user) return;

    // Fetch broadcast config
    fetch('/api/broadcast')
      .then((res) => {
        if (res.ok) return res.json();
        return null;
      })
      .then((data) => {
        if (data && data.broadcast) {
          const b = data.broadcast;
          setBroadcast(b);

          if (!b.broadcast_active || !b.broadcast_message) {
            setIsOpen(false);
            return;
          }

          // Check target audience
          const isTarget = b.broadcast_target === 'all' || b.broadcast_target === user.role;
          if (!isTarget) {
            setIsOpen(false);
            return;
          }

          // Check local storage to see if user dismissed it
          const dismissKey = `ticker_dismissed_${user.id}_${encodeURIComponent(b.broadcast_title)}`;
          const isDismissed = localStorage.getItem(dismissKey);
          if (isDismissed === 'true') {
            setIsOpen(false);
          } else {
            setIsOpen(true);
          }
        }
      })
      .catch(() => {});
  }, [user]);

  const handleClose = () => {
    if (broadcast && user) {
      const dismissKey = `ticker_dismissed_${user.id}_${encodeURIComponent(broadcast.broadcast_title)}`;
      localStorage.setItem(dismissKey, 'true');
    }
    setIsOpen(false);
  };

  if (!isOpen || !broadcast) return null;

  // Clean the message (remove newlines for a single horizontal line ticker)
  const singleLineMessage = broadcast.broadcast_message.replace(/\r?\n|\r/g, '  |  ');

  return (
    <div style={{
      background: 'linear-gradient(90deg, rgba(20, 20, 20, 0.7), rgba(212, 175, 55, 0.08))',
      backdropFilter: 'blur(12px)',
      WebkitBackdropFilter: 'blur(12px)',
      border: '1px solid rgba(212, 175, 55, 0.25)',
      borderRadius: 16,
      padding: '8px 16px',
      display: 'flex',
      alignItems: 'center',
      gap: 15,
      overflow: 'hidden',
      marginBottom: 20,
      position: 'relative',
      boxShadow: '0 8px 32px rgba(0, 0, 0, 0.3), inset 0 0 10px rgba(212, 175, 55, 0.05)',
      direction: 'rtl',
    }}>
      {/* Inline styles for keyframe scrolling animation and pulsing dot */}
      <style dangerouslySetInnerHTML={{__html: `
        @keyframes ticker-scroll {
          0% {
            transform: translate3d(5%, 0, 0);
          }
          100% {
            transform: translate3d(-105%, 0, 0);
          }
        }
        @keyframes pulse-dot {
          0% {
            transform: scale(0.95);
            box-shadow: 0 0 0 0 rgba(239, 68, 68, 0.7);
          }
          70% {
            transform: scale(1);
            box-shadow: 0 0 0 6px rgba(239, 68, 68, 0);
          }
          100% {
            transform: scale(0.95);
            box-shadow: 0 0 0 0 rgba(239, 68, 68, 0);
          }
        }
        .ticker-text-container {
          animation: ticker-scroll 35s linear infinite;
        }
        .ticker-text-container:hover {
          animation-play-state: paused;
        }
      `}} />

      {/* Warning/Info Badge */}
      <div style={{
        background: 'linear-gradient(135deg, #ef4444, #b91c1c)',
        color: '#fff',
        fontSize: 11,
        fontWeight: 900,
        borderRadius: 8,
        padding: '4px 12px',
        whiteSpace: 'nowrap',
        display: 'flex',
        alignItems: 'center',
        gap: 6,
        boxShadow: '0 4px 10px rgba(239, 68, 68, 0.3)',
        zIndex: 10,
      }}>
        <span style={{
          width: 6,
          height: 6,
          background: '#fff',
          borderRadius: '50%',
          display: 'inline-block',
          animation: 'pulse-dot 1.5s infinite',
        }} />
        <i className="fas fa-bullhorn" />
        <span>{broadcast.broadcast_title}</span>
      </div>

      {/* Marquee text container */}
      <div style={{
        flex: 1,
        overflow: 'hidden',
        position: 'relative',
        display: 'flex',
        alignItems: 'center',
      }}>
        <div 
          className="ticker-text-container" 
          style={{
            whiteSpace: 'nowrap',
            color: '#eee',
            fontSize: 13,
            fontWeight: 700,
            cursor: 'pointer',
            paddingRight: '10%',
            display: 'inline-block',
          }}
        >
          {singleLineMessage}
        </div>
      </div>

      {/* Close Button */}
      <button
        onClick={handleClose}
        style={{
          background: 'rgba(255, 255, 255, 0.05)',
          border: '1px solid rgba(255, 255, 255, 0.1)',
          color: '#888',
          cursor: 'pointer',
          fontSize: 12,
          padding: 6,
          borderRadius: 8,
          transition: '0.2s',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: 26,
          height: 26,
          zIndex: 10,
        }}
        onMouseOver={(e) => {
          e.currentTarget.style.color = '#ef4444';
          e.currentTarget.style.background = 'rgba(239, 68, 68, 0.1)';
          e.currentTarget.style.borderColor = 'rgba(239, 68, 68, 0.2)';
        }}
        onMouseOut={(e) => {
          e.currentTarget.style.color = '#888';
          e.currentTarget.style.background = 'rgba(255, 255, 255, 0.05)';
          e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.1)';
        }}
      >
        <i className="fas fa-times" />
      </button>
    </div>
  );
}
