import { clsx } from 'clsx';
import { AlertCircle, CheckCircle2, Info, TriangleAlert, X } from 'lucide-react';
import type { Notification } from '../../context/notification-context';

const styles = {
  success: { icon: CheckCircle2, color: 'text-emerald-500' },
  error: { icon: AlertCircle, color: 'text-rose-500' },
  warning: { icon: TriangleAlert, color: 'text-amber-500' },
  info: { icon: Info, color: 'text-brand-500' },
};

export function ToastViewport({
  notifications,
  onDismiss,
}: {
  notifications: Notification[];
  onDismiss: (id: number) => void;
}) {
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 top-4 z-50 flex flex-col items-center gap-2 px-4 sm:items-end sm:pr-6"
    >
      {notifications.map((n) => {
        const { icon: Icon, color } = styles[n.tone];
        return (
          <div
            key={n.id}
            role="status"
            className="pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-lg"
          >
            <Icon className={clsx('mt-0.5 h-5 w-5 shrink-0', color)} aria-hidden />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-slate-900">{n.title}</p>
              {n.message && <p className="mt-0.5 text-sm text-slate-600">{n.message}</p>}
            </div>
            <button
              onClick={() => onDismiss(n.id)}
              className="focus-ring rounded text-slate-400 hover:text-slate-600"
              aria-label="Dismiss notification"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
