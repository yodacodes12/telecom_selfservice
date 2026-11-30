import { Database, PlugZap } from 'lucide-react';
import { useAsync } from '../hooks/useAsync';
import { portalService } from '../services/portalService';
import { Card, ErrorState, SkeletonRows, StatusBadge } from './ui';

const INTEGRATION_LABELS: Record<string, string> = {
  billing: 'Billing',
  payment: 'Payment gateway',
  provisioning: 'Provisioning',
  usage: 'Usage mediation',
  sms: 'SMS gateway',
};

/** Live API / database / integration status from GET /health. */
export function SystemHealthCard() {
  const { data, loading, error, reload } = useAsync(portalService.health);
  return (
    <Card
      title="System health"
      description="Live from /api/v1/health"
      actions={data && <StatusBadge status={data.status} />}
    >
      {loading && <SkeletonRows rows={4} />}
      {error && <ErrorState title="API unreachable" message={error} onRetry={reload} />}
      {data && (
        <ul className="space-y-3 text-sm">
          <li className="flex items-center justify-between">
            <span className="flex items-center gap-2 text-slate-700">
              <Database className="h-4 w-4 text-slate-400" />
              Database
            </span>
            <span className="flex items-center gap-2">
              {data.database.latencyMs !== undefined && (
                <span className="text-xs text-slate-500">{data.database.latencyMs} ms</span>
              )}
              <StatusBadge status={data.database.status} />
            </span>
          </li>
          {data.integrations.map((i) => (
            <li key={i.name} className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-slate-700">
                <PlugZap className="h-4 w-4 text-slate-400" />
                {INTEGRATION_LABELS[i.name] ?? i.name}
              </span>
              <span className="text-xs font-medium uppercase text-slate-500">
                {i.mode} · {i.healthy ? 'up' : 'down'}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
