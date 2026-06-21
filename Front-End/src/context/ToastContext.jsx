import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { CheckCircle2, XCircle, X } from 'lucide-react';
import { cn } from '@/lib/utils';

const ToastContext = createContext(null);

const TOAST_DURATION_MS = 3500;

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id));
  }, []);

  const toast = useCallback(
    ({ title, message, type = 'success', duration = TOAST_DURATION_MS }) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
      setToasts((prev) => [...prev, { id, title, message, type }]);

      window.setTimeout(() => {
        dismissToast(id);
      }, duration);
    },
    [dismissToast]
  );

  const value = useMemo(() => ({ toast, dismissToast }), [toast, dismissToast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed right-4 top-4 z-[100] flex w-[min(360px,calc(100vw-2rem))] flex-col gap-3">
        {toasts.map((item) => {
          const isSuccess = item.type === 'success';
          return (
            <div
              key={item.id}
              className={cn(
                'pointer-events-auto rounded-xl border px-4 py-3 shadow-[0_12px_30px_rgba(0,0,0,0.45)] backdrop-blur-md animate-in slide-in-from-right-6 fade-in duration-300',
                isSuccess
                  ? 'border-emerald-500/35 bg-[#062f23]/95 text-emerald-200'
                  : 'border-rose-500/35 bg-[#330a12]/95 text-rose-200'
              )}
            >
              <div className="flex items-start gap-3">
                <div className={cn('mt-0.5', isSuccess ? 'text-emerald-400' : 'text-rose-400')}>
                  {isSuccess ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
                </div>
                <div className="min-w-0 flex-1">
                  {item.title ? <p className="text-sm font-semibold">{item.title}</p> : null}
                  {item.message ? <p className="text-xs opacity-90">{item.message}</p> : null}
                </div>
                <button
                  type="button"
                  onClick={() => dismissToast(item.id)}
                  className="rounded p-1 opacity-80 transition hover:bg-white/10 hover:opacity-100"
                  aria-label="Tutup notifikasi"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within ToastProvider');
  }
  return context;
}
