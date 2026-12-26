import { clsx } from 'clsx';
import { Info, X, type LucideIcon } from 'lucide-react';
import { useEffect, useId, type ReactNode, type TextareaHTMLAttributes } from 'react';
import type {
  CareStatus,
  ComplaintCategory,
  CreditApprovalStatus,
  TicketPriority,
} from '../../types/support';
import { COMPLAINT_CATEGORY_LABELS } from './sampleData';
import { useSampleMode } from '../../hooks/useSampleMode';
import './care-theme.css';

/** Wraps Module 5 pages so Slate & Indigo tokens and IBM Plex Sans apply only here. */
export function CareShell({ children }: { children: ReactNode }) {
  return <div className="care-scope">{children}</div>;
}

/** Honest preview banner for the Zeroth Review frontend foundation. */
export function CarePreviewBanner({ children }: { children: ReactNode }) {
  // The banner explains the sample data, so it only shows while sample mode is on.
  if (!useSampleMode()) return null;
  return (
    <div
      role="note"
      className="care-banner mb-6 flex items-start gap-3 rounded-xl px-4 py-3 text-sm"
    >
      <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#4338CA]" aria-hidden />
      <p className="text-[#475569]">
        <span className="font-semibold text-[#0F172A]">Zeroth Review Preview · Sample Data Only.</span>{' '}
        {children}
      </p>
    </div>
  );
}

const STAT_TONES = {
  indigo: 'bg-[#EEF2FF] text-[#4338CA]',
  sky: 'bg-sky-50 text-[#0284C7]',
  emerald: 'bg-emerald-50 text-emerald-700',
  amber: 'bg-amber-50 text-amber-700',
  rose: 'bg-rose-50 text-rose-700',
};

export function CareStatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = 'indigo',
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon: LucideIcon;
  tone?: keyof typeof STAT_TONES;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition-colors hover:border-indigo-200">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#475569]">{label}</p>
          <p className="care-tabular mt-2 text-2xl font-bold text-[#0F172A]">{value}</p>
        </div>
        <span
          className={clsx(
            'grid h-10 w-10 shrink-0 place-items-center rounded-lg',
            STAT_TONES[tone],
          )}
        >
          <Icon className="h-5 w-5" aria-hidden />
        </span>
      </div>
      {hint && <p className="mt-3 text-xs text-[#475569]">{hint}</p>}
    </div>
  );
}

const STATUS_STYLES: Record<CareStatus | CreditApprovalStatus | 'ACTIVE' | 'SUSPENDED', string> = {
  OPEN: 'bg-[#EEF2FF] text-[#3730A3] ring-indigo-200',
  IN_PROGRESS: 'bg-sky-50 text-[#0284C7] ring-sky-200',
  ON_HOLD: 'bg-amber-50 text-amber-800 ring-amber-200',
  RESOLVED: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
  CLOSED: 'bg-slate-100 text-[#475569] ring-slate-200',
  CANCELLED: 'bg-slate-100 text-[#475569] ring-slate-200',
  PENDING_APPROVAL: 'bg-amber-50 text-amber-800 ring-amber-200',
  APPROVED: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
  REJECTED: 'bg-rose-50 text-rose-700 ring-rose-200',
  APPLIED: 'bg-slate-100 text-[#475569] ring-slate-200',
  ACTIVE: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
  SUSPENDED: 'bg-rose-50 text-rose-700 ring-rose-200',
};

const STATUS_LABELS: Record<string, string> = {
  PENDING_APPROVAL: 'Pending',
  IN_PROGRESS: 'In Progress',
  ON_HOLD: 'On Hold',
};

function formatCareLabel(value: string): string {
  if (STATUS_LABELS[value]) return STATUS_LABELS[value];
  return value
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/^\w/, (c) => c.toUpperCase());
}

export function CareStatusBadge({
  status,
}: {
  status: CareStatus | CreditApprovalStatus | 'ACTIVE' | 'SUSPENDED';
}) {
  return (
    <span
      className={clsx(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset',
        STATUS_STYLES[status],
      )}
    >
      {formatCareLabel(status)}
    </span>
  );
}

const PRIORITY_STYLES: Record<TicketPriority, string> = {
  LOW: 'bg-slate-100 text-[#475569] ring-slate-200',
  MEDIUM: 'bg-sky-50 text-[#0284C7] ring-sky-200',
  HIGH: 'bg-amber-50 text-amber-800 ring-amber-200',
  CRITICAL: 'bg-rose-50 text-rose-700 ring-rose-200',
};

export function CarePriorityBadge({ priority }: { priority: TicketPriority }) {
  return (
    <span
      className={clsx(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset',
        PRIORITY_STYLES[priority],
      )}
    >
      {formatCareLabel(priority)}
    </span>
  );
}

export function CareCategoryTag({ category }: { category: ComplaintCategory }) {
  return (
    <span className="inline-flex items-center rounded-md bg-[#F8FAFC] px-2 py-0.5 text-xs font-medium text-[#475569] ring-1 ring-inset ring-slate-200">
      {COMPLAINT_CATEGORY_LABELS[category]}
    </span>
  );
}

interface CareTextAreaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
  error?: string;
  hint?: string;
}

export function CareTextArea({
  label,
  error,
  hint,
  className,
  rows = 4,
  ...rest
}: CareTextAreaProps) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-[#0F172A]">
        {label}
      </label>
      <textarea
        id={id}
        rows={rows}
        aria-invalid={Boolean(error)}
        aria-describedby={error || hint ? `${id}-msg` : undefined}
        className={clsx(
          'care-input block w-full rounded-lg border-0 bg-white px-3 py-2 text-sm text-[#0F172A] shadow-sm ring-1 ring-inset placeholder:text-slate-400 disabled:bg-slate-50',
          error ? 'ring-rose-400' : 'ring-slate-300',
        )}
        {...rest}
      />
      {(error || hint) && (
        <p
          id={`${id}-msg`}
          className={clsx('mt-1 text-xs', error ? 'text-rose-600' : 'text-[#475569]')}
        >
          {error ?? hint}
        </p>
      )}
    </div>
  );
}

interface CareDetailDrawerProps {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
}

/** Accessible slide-over preview panel for tickets, service requests and credits. */
export function CareDetailDrawer({
  open,
  title,
  subtitle,
  onClose,
  children,
  footer,
}: CareDetailDrawerProps) {
  const titleId = useId();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="care-scope fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <div
        className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden
      />
      <aside className="relative z-10 flex h-full w-full max-w-lg flex-col bg-white shadow-2xl">
        <header className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-4">
          <div className="min-w-0">
            <h2 id={titleId} className="care-tabular text-lg font-semibold text-[#0F172A]">
              {title}
            </h2>
            {subtitle && <p className="mt-0.5 text-sm text-[#475569]">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close detail preview"
            className="care-focus rounded-lg p-1.5 text-[#475569] hover:bg-slate-100 hover:text-[#0F172A]"
          >
            <X className="h-5 w-5" aria-hidden />
          </button>
        </header>
        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
        {footer && (
          <footer className="border-t border-slate-200 bg-[#F8FAFC] px-6 py-4">{footer}</footer>
        )}
      </aside>
    </div>
  );
}
