import { Card, DataTable, PageHeader, PhaseNotice, StatusBadge } from '../../components/ui';
import { useAuth } from '../../hooks/useAuth';

const ROWS = [
  {
    id: 'GC-1',
    customer: 'Aarav Sharma',
    amount: '₹50.00',
    reason: 'Service degradation compensation',
    status: 'PENDING_APPROVAL',
    by: 'Priya Nair',
  },
];

export function GoodwillCreditsPage() {
  const { user } = useAuth();
  const isSupervisor = user?.role === 'SUPERVISOR';
  return (
    <>
      <PageHeader
        title="Goodwill Credits"
        description={
          isSupervisor
            ? 'Review and approve goodwill credits raised by agents.'
            : 'Request goodwill credits for affected customers.'
        }
      />
      <PhaseNotice phase={4}>
        Credit requests with approval limits and supervisor sign-off will be enabled.
      </PhaseNotice>
      <Card title={isSupervisor ? 'Awaiting your approval' : 'My requests'}>
        <DataTable
          rows={ROWS}
          rowKey={(r) => r.id}
          columns={[
            {
              key: 'c',
              header: 'Customer',
              render: (r) => <span className="font-medium text-slate-900">{r.customer}</span>,
            },
            { key: 'a', header: 'Amount', render: (r) => r.amount },
            {
              key: 'r',
              header: 'Reason',
              render: (r) => r.reason,
              className: 'px-5 py-3 text-slate-700',
            },
            { key: 'b', header: 'Requested by', render: (r) => r.by },
            { key: 's', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
          ]}
        />
      </Card>
    </>
  );
}
