'use client';

import { User } from '@/lib/types';

interface HeaderProps {
  user: User;
  title: string;
}

export default function Header({ user, title }: HeaderProps) {
  return (
    <div style={{
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 25,
    }}>
      <div>
        <h1 style={{ fontSize: 24, fontWeight: 900, color: '#d4af37', margin: 0 }}>
          {title}
        </h1>
        <p style={{ color: '#666', fontSize: 13, margin: '5px 0 0 0' }}>
          <i className="fas fa-user" /> {user.full_name}
          {' | '}
          <i className="fas fa-wallet" /> رصيد المحفظة: <span style={{ color: '#22c55e', fontWeight: 700 }}>{user.wallet_balance.toLocaleString('ar-SA')} ل.س</span>
        </p>
      </div>
    </div>
  );
}
