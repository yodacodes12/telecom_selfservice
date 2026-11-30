import { Card, DataTable, PageHeader, PhaseNotice, StatusBadge } from '../../components/ui';

const ROWS = [
  {
    id: 'SR-000001',
    type: 'SIM_REPLACEMENT',
    customer: 'Diya Menon',
    status: 'OPEN',
    assignee: 'Vikram Singh',
  },
  {
    id: 'SR-000002',
    type: 'ADDRESS_CHANGE',
    customer: 'Kabir Rao',
    status: 'IN_PROGRESS',
    assignee: 'Priya Nair',
  },
];

export function ServiceRequestsPage() {
  return (
    <>
      <PageHeader
        title="Service Requests"
        description="SIM replacements, number ports, address changes and plan migrations."
      />
      <PhaseNotice phase={4}>
        Request assignment, status workflow and provisioning hand-off will be enabled.
      </PhaseNotice>
      <Card title="Open requests">
        <DataTable
          rows={ROWS}
          rowKey={(r) => r.id}
          columns={[
            {
              key: 'id',
              header: 'Request',
              render: (r) => <span className="font-medium text-slate-900">{r.id}</span>,
            },
            { key: 't', header: 'Type', render: (r) => r.type.replace(/_/g, ' ').toLowerCase() },
            { key: 'c', header: 'Customer', render: (r) => r.customer },
            { key: 'a', header: 'Assignee', render: (r) => r.assignee },
            { key: 's', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
          ]}
        />
      </Card>
    </>
  );
}
