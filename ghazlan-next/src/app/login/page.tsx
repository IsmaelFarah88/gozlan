'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function LoginPage() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error);
        setLoading(false);
        return;
      }

      const role = data.user.role;
      const redirectMap: Record<string, string> = {
        admin: '/admin',
        employee: '/employee',
        agent: '/agent',
        subscriber: '/subscriber',
      };
      window.location.href = redirectMap[role] || '/admin';
    } catch {
      setError('حدث خطأ في الاتصال');
      setLoading(false);
    }
  };

  return (
    <div style={{
      background: '#000',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      height: '100vh',
      fontFamily: "'Cairo', sans-serif",
    }}>
      <div style={{
        background: 'linear-gradient(145deg, #111, #050505)',
        width: 350,
        padding: 40,
        borderRadius: 25,
        border: '1px solid #222',
        textAlign: 'center',
        position: 'relative',
        boxShadow: '0 20px 50px rgba(0,0,0,0.8)',
      }}>
        <div style={{
          position: 'absolute',
          top: '25%', height: '50%', width: 2,
          background: '#d4af37',
          boxShadow: '0 0 15px #d4af37',
          left: 0,
        }} />
        <div style={{
          position: 'absolute',
          top: '25%', height: '50%', width: 2,
          background: '#d4af37',
          boxShadow: '0 0 15px #d4af37',
          right: 0,
        }} />

        <div style={{ fontSize: 50, color: '#d4af37', marginBottom: 10 }}>
          <i className="fas fa-crown" />
        </div>
        <div style={{
          fontSize: 30,
          fontWeight: 900,
          marginBottom: 30,
          background: 'linear-gradient(to bottom, #fceabb 0%, #d4af37 50%, #b38b1b 100%)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
        }}>
          غزلان نت
        </div>

        {error && (
          <div style={{ color: '#ff4d4d', fontSize: 14, marginBottom: 15 }}>{error}</div>
        )}

        <form onSubmit={handleSubmit}>
          <input
            type="text"
            placeholder="اسم المستخدم"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
            style={{
              width: '100%',
              padding: 15,
              background: '#1a1a1a',
              border: '1px solid #333',
              borderRadius: 12,
              color: '#fff',
              marginBottom: 20,
              outline: 'none',
              textAlign: 'center',
              fontFamily: "'Cairo'",
              boxSizing: 'border-box',
            }}
            onFocus={(e) => e.target.style.borderColor = '#d4af37'}
            onBlur={(e) => e.target.style.borderColor = '#333'}
          />
          <input
            type="password"
            placeholder="كلمة المرور"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            style={{
              width: '100%',
              padding: 15,
              background: '#1a1a1a',
              border: '1px solid #333',
              borderRadius: 12,
              color: '#fff',
              marginBottom: 20,
              outline: 'none',
              textAlign: 'center',
              fontFamily: "'Cairo'",
              boxSizing: 'border-box',
            }}
            onFocus={(e) => e.target.style.borderColor = '#d4af37'}
            onBlur={(e) => e.target.style.borderColor = '#333'}
          />
          <button
            type="submit"
            disabled={loading}
            style={{
              width: '100%',
              padding: 15,
              background: loading ? '#666' : 'linear-gradient(90deg, #b38b1b, #d4af37, #b38b1b)',
              border: 'none',
              borderRadius: 12,
              color: '#000',
              fontWeight: 900,
              fontSize: 18,
              cursor: loading ? 'not-allowed' : 'pointer',
              transition: '0.3s',
            }}
          >
            {loading ? 'جاري الدخول...' : 'دخول النظام'}
          </button>
        </form>
      </div>
    </div>
  );
}
