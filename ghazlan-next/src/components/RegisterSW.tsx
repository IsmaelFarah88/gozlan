'use client';

import { useEffect } from 'react';

export default function RegisterSW() {
  useEffect(() => {
    if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
      // Register service worker when the page has fully loaded
      const handleLoad = () => {
        navigator.serviceWorker.register('/sw.js')
          .then((registration) => {
            console.log('💡 [Ghazlan Net SW] Registered successfully with scope:', registration.scope);
          })
          .catch((error) => {
            console.error('❌ [Ghazlan Net SW] Registration failed:', error);
          });
      };

      if (document.readyState === 'complete') {
        handleLoad();
      } else {
        window.addEventListener('load', handleLoad);
        return () => window.removeEventListener('load', handleLoad);
      }
    }
  }, []);

  return null;
}
