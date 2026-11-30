import { Plus } from 'lucide-react';
import { Button, Card, DataTable, PageHeader, PhaseNotice, StatusBadge } from '../../components/ui';

const ROWS = [
  { code: 'PRE-299', name: 'Smart 28', type: 'PREPAID', price: '₹299', status: 'ACTIVE' },
  { code: 'POST-999', name: 'Postpaid Premium', type: 'POSTPAID', price: '₹999', status: 'ACTIVE' },
  {
    code: 'PRE-349-5G',
    name: '5G Booster 28',
    type: 'PREPAID',
    price: '₹349',
    status: 'SCHEDULED',
  },
  { code: 'PRE-99-DRAFT', name: 'Student Lite', type: 'PREPAID', price: '₹99', status: 'DRAFT' },
];

export function PlanManagementPage() {
  return (
    <>
      <PageHeader
        title="Plan Management"
        description="Create, edit, version and retire prepaid and postpaid plans."
        actions={
          <Button icon={<Plus className="h-4 w-4" />} disabled>
            New plan
          </Button>
        }
      />
      <PhaseNotice phase={5}>
        Plan CRUD with draft → scheduled → active → retired lifecycle and audit trail will be
        enabled.
      </PhaseNotice>
      <Card title="Plans">
        <DataTable
          rows={ROWS}
          rowKey={(r) => r.code}
          columns={[
            {
              key: 'code',
              header: 'Code',
              render: (r) => <span className="font-mono text-xs">{r.code}</span>,
            },
            {
              key: 'name',
              header: 'Name',
              render: (r) => <span className="font-medium text-slate-900">{r.name}</span>,
            },
            { key: 'type', header: 'Type', render: (r) => r.type },
            { key: 'price', header: 'Price', render: (r) => r.price },
            { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
          ]}
        />
      </Card>
    </>
  );
}
