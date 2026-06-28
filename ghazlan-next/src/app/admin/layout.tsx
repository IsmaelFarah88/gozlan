'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Sidebar from '@/components/Sidebar';
import Header from '@/components/Header';
import NotificationsDropdown from '@/components/NotificationsDropdown';
import BroadcastTicker from '@/components/BroadcastTicker';
import { User } from '@/lib/types';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const router = useRouter();

  useEffect(() => {
    fetch('/api/auth/me')
      .then((res) => {
        if (!res.ok) throw new Error('Unauthorized');
        return res.json();
      })
      .then((data) => {
        if (data.user.role !== 'admin' && data.user.role !== 'employee') {
          window.location.href = '/login';
          return;
        }
        setUser(data.user);
        setLoading(false);
      })
      .catch(() => {
        window.location.href = '/login';
      });
  }, [router]);

  if (loading) {
    return (
      <div style={{ background: '#000', height: '100vh', display: 'flex', alignItems: 'center', justifyItems: 'center', justifyContent: 'center' }}>
        <div style={{ color: '#d4af37', fontSize: 24 }}>جاري التحميل...</div>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#0c0c0c', overflowX: 'hidden', maxWidth: '100vw' }}>
      <div className="no-print">
        <Sidebar user={user!} isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} />
      </div>
      
      <div className="flex-1 mr-0 lg:mr-[220px] p-5 md:p-8 flex flex-col transition-all duration-300 overflow-x-hidden print-no-padding">
        {/* Top Navbar for Mobile/Tablet */}
        <div className="flex lg:hidden items-center justify-between bg-black/40 backdrop-blur-md border-b border-[#222] p-4 -mx-5 -mt-5 mb-5 sticky top-0 z-[900] no-print">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsSidebarOpen(true)}
              className="text-[#d4af37] text-xl p-1 focus:outline-none"
            >
              <i className="fas fa-bars" />
            </button>
            <span className="text-[#d4af37] font-black text-lg flex items-center gap-1.5">
              <i className="fas fa-crown text-base" /> غزلان نت
            </span>
          </div>
          <NotificationsDropdown />
        </div>

        <div className="no-print">
          <BroadcastTicker user={user!} />
        </div>
        
        <div className="flex justify-between items-start no-print">
          <Header user={user!} title="لوحة تحكم المدير" />
          <div className="hidden lg:block">
            <NotificationsDropdown />
          </div>
        </div>
        
        {children}
      </div>
    </div>
  );
}
