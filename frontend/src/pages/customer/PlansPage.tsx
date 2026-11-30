import { Check } from 'lucide-react';
import { useState } from 'react';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
  PhaseNotice,
} from '../../components/ui';
import { useAsync } from '../../hooks/useAsync';
import { useNotify } from '../../hooks/useNotify';
import { portalService } from '../../services/portalService';
import type { CatalogPlan } from '../../types/api';

const formatData = (mb: number | null, days: number) =>
  mb === null
    ? 'Unlimited data'
    : days > 1 && mb / days >= 1024 && mb % days === 0
      ? `${(mb / days / 1024).toFixed(1)} GB/day`
      : `${Math.round(mb / 1024)} GB`;

export function PlansPage() {
  const [type, setType] = useState<'PREPAID' | 'POSTPAID'>('PREPAID');
  const { data, loading, error, reload } = useAsync(() => portalService.planCatalog(type), [type]);
  const notify = useNotify();

  return (
    <>
      <PageHeader
        title="Plans"
        description="Browse the current plan catalog."
        actions={
          <div
            className="inline-flex rounded-lg bg-slate-100 p-1"
            role="tablist"
            aria-label="Plan type"
          >
            {(['PREPAID', 'POSTPAID'] as const).map((t) => (
              <button
                key={t}
                role="tab"
                aria-selected={type === t}
                onClick={() => setType(t)}
                className={`focus-ring rounded-md px-3 py-1.5 text-sm font-medium ${type === t ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'}`}
              >
                {t === 'PREPAID' ? 'Prepaid' : 'Postpaid'}
              </button>
            ))}
          </div>
        }
      />
      <PhaseNotice phase={3}>
        Plan comparison, recommendations and plan change/activation will be enabled.
      </PhaseNotice>
      {loading && <LoadingState label="Loading plans…" />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {data && !data.length && <EmptyState title="No plans available" />}
      {data && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {data.map((p: CatalogPlan) => (
            <Card key={p.id} bodyClassName="flex h-full flex-col p-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-semibold">{p.name}</h3>
                  <p className="text-xs text-slate-500">{p.code}</p>
                </div>
                <Badge tone="brand">{p.validityDays} days</Badge>
              </div>
              {p.description && <p className="mt-2 text-sm text-slate-500">{p.description}</p>}
              <p className="mt-4 text-3xl font-semibold">
                ₹{Number(p.price).toLocaleString('en-IN')}
              </p>
              <ul className="mt-4 flex-1 space-y-2 text-sm text-slate-600">
                {[
                  formatData(p.dataMb, p.validityDays),
                  p.voiceMinutes === null ? 'Unlimited calls' : `${p.voiceMinutes} min`,
                  p.smsCount === null ? 'Unlimited SMS' : `${p.smsCount} SMS`,
                  p.description,
                ]
                  .filter(Boolean)
                  .map((f) => (
                    <li key={f} className="flex gap-2">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-teal-500" />
                      {f}
                    </li>
                  ))}
              </ul>
              <Button
                variant="secondary"
                className="mt-5 w-full"
                onClick={() =>
                  notify('info', 'Plan changes coming soon', 'Activation is part of Phase 3.')
                }
              >
                Choose plan
              </Button>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
