'use client';

import { useState, useEffect } from 'react';

export default function PWAInstallBanner() {
  const [showBanner, setShowBanner] = useState(false);
  const [platform, setPlatform] = useState<'android' | 'ios' | 'desktop' | null>(null);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);

  useEffect(() => {
    // Avoid running on server side
    if (typeof window === 'undefined') return;

    // Check if user already dismissed the banner in this session or past 7 days
    const dismissedTime = localStorage.getItem('ghazlan_pwa_dismissed');
    if (dismissedTime) {
      const now = new Date().getTime();
      // Dismiss for 7 days
      if (now - parseInt(dismissedTime, 10) < 7 * 24 * 60 * 60 * 1000) {
        return;
      }
    }

    // Check if already in standalone mode (app is installed and running as app)
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches || 
                          (window.navigator as any).standalone === true;
    if (isStandalone) {
      return;
    }

    // Detect mobile platform (Android vs iOS)
    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || 
                  (/Macintosh/.test(navigator.userAgent) && 'ontouchend' in document);
    const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);

    if (isMobile) {
      setPlatform(isIOS ? 'ios' : 'android');
      setShowBanner(true);
    }

    // Listen for beforeinstallprompt event for Android / Chrome / Edge
    const handleBeforeInstallPrompt = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
      
      // If we are not on mobile, we can still show it for desktop if supported
      if (!isMobile) {
        setPlatform('desktop');
        setShowBanner(true);
      }
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    
    // Show native prompt
    deferredPrompt.prompt();
    
    // Wait for user choice
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      console.log('User accepted the PWA install prompt');
      setShowBanner(false);
    }
    setDeferredPrompt(null);
  };

  const handleDismiss = () => {
    setShowBanner(false);
    // Store dismissal time in localStorage
    localStorage.setItem('ghazlan_pwa_dismissed', new Date().getTime().toString());
  };

  if (!showBanner || !platform) return null;

  return (
    <div className="fixed bottom-4 left-4 right-4 md:left-auto md:right-4 md:w-[380px] bg-black/95 backdrop-blur-md border border-[#d4af37]/30 text-white rounded-2xl p-4 shadow-[0_10px_30px_rgba(0,0,0,0.8)] z-[9999] transition-all duration-300">
      <div className="relative">
        {/* Close Button */}
        <button 
          onClick={handleDismiss}
          className="absolute -top-1 -left-1 text-gray-400 hover:text-[#d4af37] w-6 h-6 flex items-center justify-center rounded-full bg-[#111] hover:bg-[#222] transition-colors cursor-pointer"
          aria-label="إغلاق"
        >
          <i className="fas fa-times text-xs" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3 mb-2.5">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#b38b1b] to-[#fceabb] flex items-center justify-center text-black shadow-inner">
            <i className="fas fa-crown text-xl" />
          </div>
          <div className="text-right">
            <h4 className="font-black text-sm text-[#d4af37] tracking-wide">تثبيت تطبيق غزلان نت</h4>
            <p className="text-[11px] text-gray-400">تصفح أسرع وبدون انقطاع</p>
          </div>
        </div>

        {/* Content & Action depending on platform and deferredPrompt presence */}
        {platform === 'ios' || (platform === 'android' && !deferredPrompt) ? (
          <div className="text-right text-xs text-gray-200 bg-[#111] p-3 rounded-xl border border-[#222]">
            <p className="font-bold text-[#d4af37] mb-2 text-[13px]">تثبيت التطبيق على جهازك:</p>
            {platform === 'ios' ? (
              <ol className="list-decimal list-inside space-y-1.5 text-gray-300">
                <li>
                  اضغط على زر المشاركة <i className="fas fa-share-square mx-1 text-emerald-400 text-sm align-middle"></i> في أسفل المتصفح (سفاري).
                </li>
                <li>
                  مرر القائمة لأسفل ثم اختر <span className="font-bold text-white">"إضافة إلى الصفحة الرئيسية"</span> <i className="far fa-plus-square mx-1 text-[#d4af37] text-sm align-middle"></i>.
                </li>
                <li>
                  اضغط على <span className="font-bold text-white">"إضافة"</span> في أعلى اليسار لتأكيد التثبيت.
                </li>
              </ol>
            ) : (
              <ol className="list-decimal list-inside space-y-1.5 text-gray-300">
                <li>
                  اضغط على زر الخيارات (النقاط الثلاث <i className="fas fa-ellipsis-v mx-1 text-[#d4af37]"></i>) في أعلى المتصفح.
                </li>
                <li>
                  اختر <span className="font-bold text-white">"إضافة إلى الشاشة الرئيسية"</span> (Add to Home screen) أو <span className="font-bold text-white">"تثبيت التطبيق"</span>.
                </li>
                <li>
                  اضغط على <span className="font-bold text-white">"إضافة"</span> أو <span className="font-bold text-white">"تثبيت"</span> للتأكيد.
                </li>
              </ol>
            )}
          </div>
        ) : (
          <div className="space-y-3 text-right">
            <p className="text-xs text-gray-300 leading-relaxed">
              احصل على وصول أسرع للوحة التحكم والإشعارات المباشرة من خلال تثبيت غزلان نت كتطبيق على جهازك.
            </p>
            <button
              onClick={handleInstallClick}
              className="w-full py-2.5 bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-2 transition-all duration-300 shadow-[0_4px_12px_rgba(16,185,129,0.2)] cursor-pointer"
            >
              <i className="fas fa-download" />
              تثبيت التطبيق الآن
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
