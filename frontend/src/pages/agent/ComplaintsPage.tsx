import { Card, DataTable, PageHeader, PhaseNotice, StatusBadge } from '../../components/ui';

const ROWS = [
  {
    id: 'TKT-000001',
    subject: 'Slow mobile data in the evening',
    customer: 'Aarav Sharma',
    priority: 'MEDIUM',
    status: 'OPEN',
  },
  {
    id: 'TKT-000002',
    subject: 'Charged twice for recharge',
    customer: 'Meera Iyer',
    priority: 'HIGH',
    status: 'IN_PROGRESS',
  },
  {
    id: 'TKT-000003',
    subject: 'Roaming pack not active',
    customer: 'Kabir Rao',
    priority: 'CRITICAL',
    status: 'OPEN',
  },
];

export function ComplaintsPage() {
  return (
    <>
      <PageHeader
        title="Complaints"
        description="Track, prioritise and resolve customer complaints within SLA."
      />
      <PhaseNotice phase={4}>
        Complaint triage, notes, escalation and resolution workflows will be enabled.
      </PhaseNotice>
      <Card title="Complaint queue">
        <DataTable
          rows={ROWS}
          rowKey={(r) => r.id}
          columns={[
            {
              key: 'id',
              header: 'Ticket',
              render: (r) => <span className="font-medium text-slate-900">{r.id}</span>,
            },
            {
              key: 's',
              header: 'Subject',
              render: (r) => r.subject,
              className: 'px-5 py-3 text-slate-700',
            },
            { key: 'c', header: 'Customer', render: (r) => r.customer },
            { key: 'p', header: 'Priority', render: (r) => <StatusBadge status={r.priority} /> },
            { key: 'st', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
          ]}
        />
      </Card>
    </>
  );
}
