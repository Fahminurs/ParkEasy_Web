import React, { useState, useEffect, useRef } from 'react';
import { Wifi, WifiOff } from 'lucide-react';

/**
 * NetworkStatus — shows a toast from the bottom of the screen:
 *  • RED  banner sliding up when the connection drops
 *  • GREEN banner sliding up when the connection is restored, then auto-hides
 */
export function NetworkStatus() {
  const [status, setStatus] = useState(null); // null | 'offline' | 'online'
  const [visible, setVisible] = useState(false);
  const hideTimer = useRef(null);

  useEffect(() => {
    const goOffline = () => {
      clearTimeout(hideTimer.current);
      setStatus('offline');
      setVisible(true);
    };

    const goOnline = () => {
      clearTimeout(hideTimer.current);
      setStatus('online');
      setVisible(true);
      // Auto-hide "online" banner after 3 seconds
      hideTimer.current = setTimeout(() => {
        setVisible(false);
      }, 3000);
    };

    window.addEventListener('offline', goOffline);
    window.addEventListener('online', goOnline);

    // Check initial state (catches cases where the page loads while already offline)
    if (!navigator.onLine) goOffline();

    return () => {
      window.removeEventListener('offline', goOffline);
      window.removeEventListener('online', goOnline);
      clearTimeout(hideTimer.current);
    };
  }, []);

  if (!status) return null;

  const isOffline = status === 'offline';

  return (
    <div
      className="fixed bottom-0 left-0 right-0 z-[9999] flex justify-center pointer-events-none"
      style={{ paddingBottom: 0 }}
    >
      <div
        className="w-full max-w-full pointer-events-auto"
        style={{
          transform: visible ? 'translateY(0)' : 'translateY(110%)',
          transition: 'transform 0.4s cubic-bezier(0.34, 1.56, 0.64, 1)',
        }}
      >
        <div
          className="flex items-center justify-center gap-3 w-full py-3 px-6"
          style={{
            background: isOffline
              ? 'linear-gradient(90deg, #7f0000, #ff073a, #7f0000)'
              : 'linear-gradient(90deg, #004d1a, #00c853, #004d1a)',
            boxShadow: isOffline
              ? '0 -4px 30px rgba(255, 7, 58, 0.5)'
              : '0 -4px 30px rgba(0, 200, 83, 0.5)',
            borderTop: isOffline
              ? '1px solid rgba(255,7,58,0.6)'
              : '1px solid rgba(0,200,83,0.6)',
          }}
        >
          {/* Animated pulse dot */}
          <span
            className="w-2.5 h-2.5 rounded-full flex-shrink-0 animate-pulse"
            style={{
              background: isOffline ? '#ff073a' : '#00e676',
              boxShadow: isOffline
                ? '0 0 10px rgba(255,7,58,0.9)'
                : '0 0 10px rgba(0,230,118,0.9)',
            }}
          />

          {isOffline ? (
            <WifiOff className="w-4 h-4 flex-shrink-0" style={{ color: '#ffcdd2' }} />
          ) : (
            <Wifi className="w-4 h-4 flex-shrink-0" style={{ color: '#b9f6ca' }} />
          )}

          <span
            className="text-sm font-bold tracking-wide font-mono"
            style={{ color: isOffline ? '#ffcdd2' : '#b9f6ca' }}
          >
            {isOffline
              ? '⚠ Tidak ada koneksi internet — Anda sedang offline'
              : '✓ Koneksi internet kembali — Anda kembali online'}
          </span>
        </div>
      </div>
    </div>
  );
}
