'use client';

import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useState, useEffect } from 'react';
import { User } from '@/lib/types';

interface SidebarProps {
  user: User;
  isOpen?: boolean;
  onClose?: () => void;
}

const navItems: Record<string, Array<{ href: string; icon: string; label: string }>> = {
  admin: [
    { href: '/admin', icon: 'fa-chart-pie', label: 'لوحة التحكم' },
    { href: '/admin/subscribers', icon: 'fa-address-book', label: 'المشتركين' },
    { href: '/admin/plans', icon: 'fa-cubes', label: 'الباقات' },
    { href: '/admin/employees', icon: 'fa-user-tie', label: 'الموظفين' },
    { href: '/admin/agents', icon: 'fa-user-gear', label: 'الوكلاء' },
    { href: '/admin/wallets', icon: 'fa-wallet', label: 'المحافظ' },
    { href: '/admin/expiring', icon: 'fa-clock', label: 'قريبو الانتهاء' },
    { href: '/admin/bills', icon: 'fa-file-invoice-dollar', label: 'الفواتير' },
    { href: '/admin/payment-requests', icon: 'fa-hand-holding-usd', label: 'طلبات الدفع' },
    { href: '/admin/tickets', icon: 'fa-headset', label: 'تذاكر الدعم' },
    { href: '/admin/sales', icon: 'fa-chart-line', label: 'التقارير' },
    { href: '/admin/mikrotik', icon: 'fa-server', label: 'الميكروتك' },
    { href: '/admin/map', icon: 'fa-map-location-dot', label: 'خريطة الشبكة' },
    { href: '/admin/broadcast', icon: 'fa-bullhorn', label: 'تعميم' },
    { href: '/admin/settings', icon: 'fa-gear', label: 'الإعدادات' },
    { href: '/admin/chat', icon: 'fa-comments', label: 'الدردشة' },
    { href: '/notifications', icon: 'fa-bell', label: 'الإشعارات' },
  ],
  employee: [
    { href: '/employee', icon: 'fa-chart-simple', label: 'الرئيسية' },
    { href: '/admin/subscribers', icon: 'fa-address-book', label: 'المشتركين' },
    { href: '/employee/map', icon: 'fa-map-location-dot', label: 'خريطة الشبكة' },
    { href: '/admin/expiring', icon: 'fa-clock', label: 'قريبو الانتهاء' },
    { href: '/employee/billing', icon: 'fa-cash-register', label: 'الدفع والفواتير' },
    { href: '/employee/tickets', icon: 'fa-headset', label: 'تذاكر الدعم' },
    { href: '/employee/chat', icon: 'fa-comments', label: 'الدردشة' },
    { href: '/notifications', icon: 'fa-bell', label: 'الإشعارات' },
  ],
  agent: [
    { href: '/agent', icon: 'fa-chart-simple', label: 'الرئيسية' },
    { href: '/agent/billing', icon: 'fa-cash-register', label: 'مركز الدفع' },
    { href: '/agent/chat', icon: 'fa-comments', label: 'الدردشة' },
    { href: '/notifications', icon: 'fa-bell', label: 'الإشعارات' },
  ],
  subscriber: [
    { href: '/subscriber', icon: 'fa-user', label: 'بياناتي' },
    { href: '/subscriber/chat', icon: 'fa-comments', label: 'الدردشة' },
    { href: '/notifications', icon: 'fa-bell', label: 'الإشعارات' },
  ],
};

export default function Sidebar({ user, isOpen, onClose }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const items = navItems[user.role] || [];

  // PWA Install Prompt State
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isInstallable, setIsInstallable] = useState(false);
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [platform, setPlatform] = useState<'android' | 'ios' | 'desktop'>('android');

  useEffect(() => {
    if (typeof window === 'undefined') return;

    // Detect platform
    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || 
                  (/Macintosh/.test(navigator.userAgent) && 'ontouchend' in document);
    const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
    
    if (isIOS) setPlatform('ios');
    else if (isMobile) setPlatform('android');
    else setPlatform('desktop');

    // Check if it's already standalone
    const standalone = window.matchMedia('(display-mode: standalone)').matches || 
                        (window.navigator as any).standalone === true;
    
    // Always show install option if not standalone
    setIsInstallable(!standalone);

    const handleBeforeInstallPrompt = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);

  const handleInstallApp = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setIsInstallable(false);
      }
      setDeferredPrompt(null);
    } else {
      setShowGuideModal(true);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    window.location.href = '/login';
  };

  return (
    <>
      {/* Backdrop for mobile drawer */}
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[999] lg:hidden"
        />
      )}

      {/* Sidebar drawer container */}
      <div
        className={`fixed top-0 right-0 h-full w-[250px] bg-black border-l-2 border-[#222] z-[1000] flex flex-col transition-transform duration-300 ease-in-out lg:translate-x-0 lg:w-[220px] ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {/* Header/Brand info */}
        <div className="relative p-5 text-center border-b-2 border-[#d4af37]">
          {/* Close button for mobile drawer */}
          <button
            onClick={onClose}
            className="absolute top-4 left-4 text-gray-400 hover:text-white lg:hidden text-xl focus:outline-none"
          >
            <i className="fas fa-times" />
          </button>
          
          <div className="fontSize-30 text-[#d4af37] text-3xl">
            <i className="fas fa-crown" />
          </div>
          <div className="text-lg font-black text-[#d4af37] mt-1.5">
            غزلان نت
          </div>
        </div>

        {/* User Info */}
        <div className="p-[12px_15px] bg-[#111] border-b border-[#222]">
          <div className="text-xs text-gray-500">مرحباً</div>
          <div className="text-sm font-bold text-white truncate">{user.full_name}</div>
          <div className="text-[11px] text-[#d4af37] bg-[#d4af37]/10 inline-block px-2.5 py-0.5 rounded-full mt-1">
            {user.role === 'admin' ? 'مدير' : user.role === 'employee' ? 'موظف' : user.role === 'agent' ? 'وكيل' : 'مشترك'}
          </div>
        </div>

        {/* Navigation Items */}
        <div className="flex-1 overflow-y-auto py-2">
          {items.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onClose}
                className={`flex items-center gap-2.5 px-5 py-3 text-sm transition-all duration-200 margin-[2px_8px] ${
                  isActive
                    ? 'font-black text-black bg-[#d4af37] border-r-4 border-[#b38b1b] rounded-l-md'
                    : 'font-semibold text-gray-400 hover:text-white hover:bg-[#111]'
                }`}
              >
                <i className={`fas ${item.icon} w-5 text-center`} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>

        {/* Dynamic PWA Install Button */}
        {isInstallable && (
          <div className="p-3 border-t border-[#222]">
            <button
              onClick={handleInstallApp}
              className="w-full py-2.5 bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-2 transition-all duration-300 shadow-[0_4px_12px_rgba(16,185,129,0.2)]"
            >
              <i className="fas fa-download animate-bounce" />
              تثبيت التطبيق على الجوال
            </button>
          </div>
        )}

        {/* Logout action */}
        <div className="p-4 border-t border-[#222]">
          <button
            onClick={handleLogout}
            className="w-full p-2.5 bg-[#1a1a1a] border border-[#333] hover:border-red-500 hover:bg-red-950/20 rounded-xl text-red-500 hover:text-red-400 cursor-pointer text-sm font-bold flex items-center justify-center gap-2 transition-all duration-200"
          >
            <i className="fas fa-sign-out-alt" />
            تسجيل خروج
          </button>
        </div>
      </div>

      {/* PWA Manual Install Guide Modal */}
      {showGuideModal && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.85)', display: 'flex', justifyContent: 'center', alignItems: 'center',
          zIndex: 10000, padding: 15, direction: 'rtl', fontFamily: 'Cairo, sans-serif'
        }}>
          <div style={{
            background: '#111', border: '1px solid #d4af37', borderRadius: 20,
            width: '100%', maxWidth: 420, padding: 25, boxShadow: '0 10px 30px rgba(0,0,0,0.5)',
            position: 'relative'
          }}>
            {/* Close Button */}
            <button 
              onClick={() => setShowGuideModal(false)}
              style={{
                position: 'absolute', top: 15, left: 15, background: 'none', border: 'none',
                color: '#aaa', cursor: 'pointer', fontSize: 18
              }}
            >
              <i className="fas fa-times" />
            </button>

            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 15, marginBottom: 20 }}>
              <div style={{
                width: 45, height: 45, borderRadius: 12,
                background: 'linear-gradient(135deg, #b38b1b 0%, #fceabb 100%)',
                display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#000', fontSize: 22,
                flexShrink: 0
              }}>
                <i className="fas fa-mobile-screen-button" />
              </div>
              <div style={{ textAlign: 'right' }}>
                <h3 style={{ color: '#d4af37', margin: 0, fontSize: 15, fontWeight: 900 }}>تثبيت تطبيق غزلان نت</h3>
                <p style={{ margin: '3px 0 0 0', color: '#888', fontSize: 11 }}>شرح إضافة لوحة التحكم للشاشة الرئيسية</p>
              </div>
            </div>

            {/* Platform Selector Tabs */}
            <div style={{ display: 'flex', background: '#0a0a0a', borderRadius: 10, padding: 4, marginBottom: 15 }}>
              <button 
                type="button"
                onClick={() => setPlatform('android')}
                style={{
                  flex: 1, padding: '8px 0', border: 'none', borderRadius: 8, cursor: 'pointer',
                  fontWeight: 'bold', fontSize: 12, transition: '0.2s',
                  background: platform === 'android' ? '#d4af37' : 'transparent',
                  color: platform === 'android' ? '#000' : '#888'
                }}
              >
                <i className="fab fa-android text-base" style={{ marginLeft: 6 }} /> أندرويد (كروم)
              </button>
              <button 
                type="button"
                onClick={() => setPlatform('ios')}
                style={{
                  flex: 1, padding: '8px 0', border: 'none', borderRadius: 8, cursor: 'pointer',
                  fontWeight: 'bold', fontSize: 12, transition: '0.2s',
                  background: platform === 'ios' ? '#d4af37' : 'transparent',
                  color: platform === 'ios' ? '#000' : '#888'
                }}
              >
                <i className="fab fa-apple text-base" style={{ marginLeft: 6 }} /> آيفون (سفاري)
              </button>
            </div>

            {/* Step Content */}
            {platform === 'ios' ? (
              <div style={{ fontSize: 13, color: '#ccc', lineHeight: '1.6', textAlign: 'right' }}>
                <ol style={{ paddingRight: 20, margin: 0, listStyleType: 'decimal' }}>
                  <li style={{ marginBottom: 10 }}>
                    افتح متصفح <strong style={{ color: '#fff' }}>Safari</strong> واذهب لصفحة النظام الحالية.
                  </li>
                  <li style={{ marginBottom: 10 }}>
                    اضغط على زر المشاركة <i className="fas fa-share-square" style={{ color: '#38bdf8', margin: '0 4px', fontSize: 15 }} /> في أسفل المتصفح.
                  </li>
                  <li style={{ marginBottom: 10 }}>
                    مرر القائمة لأسفل ثم اضغط على <strong style={{ color: '#fff' }}>"إضافة إلى الصفحة الرئيسية"</strong> <i className="far fa-plus-square" style={{ color: '#d4af37', margin: '0 4px', fontSize: 15 }} />.
                  </li>
                  <li style={{ marginBottom: 5 }}>
                    اضغط على زر <strong style={{ color: '#fff' }}>"إضافة"</strong> في أعلى اليسار لتأكيد التثبيت.
                  </li>
                </ol>
              </div>
            ) : (
              <div style={{ fontSize: 13, color: '#ccc', lineHeight: '1.6', textAlign: 'right' }}>
                <ol style={{ paddingRight: 20, margin: 0, listStyleType: 'decimal' }}>
                  <li style={{ marginBottom: 10 }}>
                    افتح متصفح <strong style={{ color: '#fff' }}>Google Chrome</strong> على صفحة النظام الحالية.
                  </li>
                  <li style={{ marginBottom: 10 }}>
                    اضغط على زر القائمة (النقاط الثلاث <i className="fas fa-ellipsis-v" style={{ margin: '0 4px' }} />) في أعلى يسار المتصفح.
                  </li>
                  <li style={{ marginBottom: 10 }}>
                    اختر <strong style={{ color: '#fff' }}>"إضافة إلى الشاشة الرئيسية"</strong> (Add to Home screen) أو <strong style={{ color: '#fff' }}>"تثبيت التطبيق"</strong>.
                  </li>
                  <li style={{ marginBottom: 5 }}>
                    اضغط على <strong style={{ color: '#fff' }}>"تثبيت"</strong> أو <strong style={{ color: '#fff' }}>"إضافة"</strong> للتأكيد.
                  </li>
                </ol>
              </div>
            )}

            <button 
              onClick={() => setShowGuideModal(false)}
              className="btn-gold"
              style={{
                width: '100%', padding: 12, border: 'none', borderRadius: 10,
                cursor: 'pointer', fontWeight: 'bold', fontSize: 13, marginTop: 20
              }}
            >
              موافق، سأقوم بالتثبيت الآن
            </button>
          </div>
        </div>
      )}
    </>
  );
}
