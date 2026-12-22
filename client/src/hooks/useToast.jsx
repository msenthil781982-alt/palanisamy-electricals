import React, { createContext, useContext, useState, useCallback } from 'react';
import { CheckCircle2, AlertTriangle, XCircle, Info, X } from 'lucide-react';

const ToastContext = createContext(null);

const ICONS = {
  success: { Icon: CheckCircle2, style: 'border-emerald-400/40 bg-emerald-500/15 text-emerald-600 dark:text-emerald-300' },
  error: { Icon: XCircle, style: 'border-rose-400/40 bg-rose-500/15 text-rose-600 dark:text-rose-300' },
  warning: { Icon: AlertTriangle, style: 'border-amber-400/40 bg-amber-500/15 text-amber-600 dark:text-amber-300' },
  info: { Icon: Info, style: 'border-cyan-400/40 bg-cyan-500/15 text-cyan-700 dark:text-cyan-300' },
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const dismiss = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const show = useCallback(
    (message, type = 'info', duration = 4000) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev, { id, message, type }]);
      if (duration > 0) {
        setTimeout(() => dismiss(id), duration);
      }
    },
    [dismiss]
  );

  const toast = {
    success: (msg) => show(msg, 'success'),
    error: (msg) => show(msg, 'error', 5500),
    warning: (msg) => show(msg, 'warning'),
    info: (msg) => show(msg, 'info'),
  };

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className="fixed top-4 right-4 z-[100] flex flex-col gap-2.5 max-w-sm w-full pointer-events-none no-print">
        {toasts.map(({ id, message, type }) => {
          const { Icon, style } = ICONS[type] || ICONS.info;
          return (
            <div
              key={id}
              className={`pointer-events-auto flex items-start gap-3 rounded-xl border px-4 py-3 shadow-xl backdrop-blur-xl bg-white/95 dark:bg-navy-850/95 animate-slide-up ${style}`}
            >
              <Icon className="w-5 h-5 flex-shrink-0 mt-0.5" />
              <p className="text-sm font-medium text-slate-800 dark:text-slate-100 flex-1 leading-snug">
                {message}
              </p>
              <button
                onClick={() => dismiss(id)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside ToastProvider');
  return ctx;
};

