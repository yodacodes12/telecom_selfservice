import { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { Avatar } from '../../components/admin/Avatar';
import {
  Badge,
  Button,
  Card,
  DataTable,
  ErrorState,
  LoadingState,
  PageHeader,
  SelectField,
  type Column,
} from '../../components/ui';
import { useAsync } from '../../hooks/useAsync';
import { adminService } from '../../services/adminService';
import type { AdminAuditLog } from '../../types/admin';

export function AuditLogsPage() {
  const [entityFilter, setEntityFilter] = useState('ALL');
  const { data: logs, loading, error, reload } = useAsync(
    () =>
      adminService.listAuditLogs(
        entityFilter === 'ALL' ? undefined : { entityType: entityFilter },
      ),
    [entityFilter],
  );

  if (loading) return <LoadingState label="Loading audit logs…" />;
  if (error || !logs) return <ErrorState message={error ?? 'Failed to load audit logs'} onRetry={reload} />;

  const columns: Column<AdminAuditLog>[] = [
    {
      key: 'when',
      header: 'Timestamp',
      render: (l) => (
        <span className="text-xs text-slate-600">{new Date(l.createdAt).toLocaleString()}</span>
      ),
    },
    {
      key: 'actor',
      header: 'Actor',
      render: (l) => (
        <div className="flex items-center gap-2.5">
          <Avatar name={l.actorName} size="sm" />
          <div>
            <p className="font-medium text-slate-900">{l.actorName}</p>
            <p className="text-xs text-slate-500">{l.actorRole}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'action',
      header: 'Action',
      render: (l) => <Badge tone="brand">{l.action.replace(/_/g, ' ')}</Badge>,
    },
    {
      key: 'entity',
      header: 'Entity',
      render: (l) => <Badge tone="neutral">{l.entityType}</Badge>,
    },
    {
      key: 'summary',
      header: 'Details',
      className: 'px-5 py-3 text-slate-700',
      render: (l) => l.summary,
    },
  ];

  return (
    <>
      <PageHeader
        title="Audit Logs"
        description="Immutable record of who changed what, and when across plans, add-ons, users and settings."
        actions={
          <Button
            size="sm"
            variant="secondary"
            icon={<RefreshCw className="h-4 w-4" />}
            onClick={reload}
          >
            Refresh
          </Button>
        }
      />

      <Card
        title={`Events (${logs.length})`}
        actions={
          <SelectField
            label=""
            aria-label="Filter by entity type"
            value={entityFilter}
            onChange={(e) => setEntityFilter(e.target.value)}
            className="w-44"
          >
            <option value="ALL">All entities</option>
            <option value="Plan">Plan</option>
            <option value="AddOn">AddOn</option>
            <option value="User">User</option>
            <option value="SystemSettings">SystemSettings</option>
          </SelectField>
        }
      >
        <DataTable columns={columns} rows={logs} rowKey={(l) => l.id} emptyMessage="No audit logs found" />
      </Card>
    </>
  );
}
