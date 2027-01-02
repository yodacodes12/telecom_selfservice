import { clsx } from 'clsx';
import { MessageSquare, PhoneCall, Wifi, type LucideIcon } from 'lucide-react';
import type { UsageLevel, UsageMeterData, UsageType } from '../../types/api';
import { formatUnits } from './formatUnits';

const LABELS: Record<UsageType, string> = { DATA: 'Data', VOICE: 'Calls', SMS: 'SMS' };
const ICONS: Record<UsageType, LucideIcon> = { DATA: Wifi, VOICE: PhoneCall, SMS: MessageSquare };

const BAR: Record<UsageLevel, string> = {
  NORMAL: 'bg-brand-500',
  WARNING: 'bg-amber-500',
  EXHAUSTED: 'bg-rose-500',
};
const TEXT: Record<UsageLevel, string> = {
  NORMAL: 'text-slate-500',
  WARNING: 'text-amber-700',
  EXHAUSTED: 'text-rose-700',
};

export function UsageMeter({ meter }: { meter: UsageMeterData }) {
  const Icon = ICONS[meter.type];
  const label = LABELS[meter.type];
  const hasBar = meter.percent !== null;

  let detail: string;
  if (meter.unlimited) detail = `Unlimited · ${formatUnits(meter.used, meter.unit)} used`;
  else if (meter.total === null)
    detail = `${formatUnits(meter.used, meter.unit)} used · no allowance`;
  else
    detail = `${formatUnits(meter.used, meter.unit)} of ${formatUnits(meter.total, meter.unit)} used`;

  let status: string | null = null;
  if (meter.level === 'EXHAUSTED') status = 'Limit reached';
  else if (meter.level === 'WARNING') status = `${meter.percent}% used`;

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-card">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-slate-100 text-slate-600">
            <Icon className="h-4 w-4" aria-hidden />
          </span>
          <h3 className="text-sm font-semibold text-slate-900">{label}</h3>
        </div>
        {status && <span className={clsx('text-xs font-medium', TEXT[meter.level])}>{status}</span>}
      </div>
      <p className="mt-3 text-2xl font-semibold text-slate-900">
        {meter.unlimited
          ? 'Unlimited'
          : meter.remaining !== null
            ? formatUnits(meter.remaining, meter.unit)
            : formatUnits(meter.used, meter.unit)}
        {!meter.unlimited && meter.remaining !== null && (
          <span className="ml-1 text-sm font-normal text-slate-500">left</span>
        )}
      </p>
      {hasBar && (
        <div
          className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100"
          role="progressbar"
          aria-label={`${label} used`}
          aria-valuenow={meter.percent ?? 0}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className={clsx('h-full rounded-full transition-all', BAR[meter.level])}
            style={{ width: `${meter.percent}%` }}
          />
        </div>
      )}
      <p className={clsx('mt-2 text-xs', hasBar ? TEXT[meter.level] : 'text-slate-500')}>
        {detail}
      </p>
    </div>
  );
}
