import { clsx } from 'clsx';
import type { LucideIcon } from 'lucide-react';

interface StatCardProps {
  label: string;
  value: string;
  hint?: string;
  icon: LucideIcon;
  tone?: 'brand' | 'accent' | 'amber' | 'rose';
  /** 0–100; renders a progress bar when provided. */
  progress?: number;
}

const tones = {
  brand: 'bg-brand-50 text-brand-600',
  accent: 'bg-teal-50 text-teal-600',
  amber: 'bg-amber-50 text-amber-600',
  rose: 'bg-rose-50 text-rose-600',
};
const bars = {
  brand: 'bg-brand-500',
  accent: 'bg-teal-500',
  amber: 'bg-amber-500',
  rose: 'bg-rose-500',
};

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = 'brand',
  progress,
}: StatCardProps) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-card">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p>
          <p className="mt-2 truncate text-2xl font-semibold text-slate-900">{value}</p>
        </div>
        <span
          className={clsx('grid h-10 w-10 shrink-0 place-items-center rounded-lg', tones[tone])}
        >
          <Icon className="h-5 w-5" aria-hidden />
        </span>
      </div>
      {progress !== undefined && (
        <div
          className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-slate-100"
          role="progressbar"
          aria-valuenow={progress}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className={clsx('h-full rounded-full', bars[tone])}
            style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
          />
        </div>
      )}
      {hint && <p className="mt-3 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}
