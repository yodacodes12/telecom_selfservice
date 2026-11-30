import {
  Card,
  DataTable,
  ErrorState,
  LoadingState,
  PageHeader,
  PhaseNotice,
  StatusBadge,
} from '../../components/ui';
import { useAsync } from '../../hooks/useAsync';
import { portalService } from '../../services/portalService';

export function ConnectionsPage() {
  const { data, loading, error, reload } = useAsync(portalService.myProfile);
  const rows =
    data?.accounts.flatMap((a) =>
      a.connections.map((c) => ({ ...c, accountNumber: a.accountNumber })),
    ) ?? [];

  return (
    <>
      <PageHeader
        title="My Connections"
        description="Every mobile number linked to your customer profile."
      />
      <PhaseNotice phase={2}>
        Connection details, SIM information and suspend/resume requests will be added here.
      </PhaseNotice>
      <Card title="Connections" description="Live from your account">
        {loading && <LoadingState />}
        {error && <ErrorState message={error} onRetry={reload} />}
        {data && (
          <DataTable
            caption="Connections"
            rows={rows}
            rowKey={(r) => r.id}
            columns={[
              {
                key: 'msisdn',
                header: 'Number',
                render: (r) => <span className="font-medium text-slate-900">{r.msisdn}</span>,
              },
              { key: 'nick', header: 'Nickname', render: (r) => r.nickname ?? '—' },
              { key: 'type', header: 'Type', render: (r) => r.type },
              { key: 'acc', header: 'Account', render: (r) => r.accountNumber },
              { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
            ]}
          />
        )}
      </Card>
    </>
  );
}
