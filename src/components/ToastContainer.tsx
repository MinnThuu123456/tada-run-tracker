import { AlertCircle, AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import type { ToastItem } from '../types';

interface ToastContainerProps {
  toasts: ToastItem[];
}

export function ToastContainer({ toasts }: ToastContainerProps) {
  if (toasts.length === 0) return null;

  const styles = {
    success: { className: 'bg-emerald-600 text-white', Icon: CheckCircle2 },
    error: { className: 'bg-rose-600 text-white', Icon: AlertCircle },
    warning: { className: 'bg-amber-500 text-white', Icon: AlertTriangle },
    info: { className: 'bg-slate-800 text-white', Icon: Info },
  };

  return (
    <div
      className="fixed top-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0"
      aria-live="polite"
      aria-atomic="true"
    >
      {toasts.map((toast) => {
        const { className, Icon } = styles[toast.type] || styles.info;
        return (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-lg text-sm font-medium animate-toast-in ${className}`}
          >
            <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="flex-1">{toast.message}</span>
          </div>
        );
      })}
    </div>
  );
}
