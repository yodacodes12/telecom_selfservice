import { Plus } from 'lucide-react';
import { Button, Card, DataTable, PageHeader, PhaseNotice, StatusBadge } from '../../components/ui';

const ROWS = [
  { code: 'DATA-10GB', name: '10 GB Data Pack', category: 'DATA', price: '₹98', status: 'ACTIVE' },
  {
    code: 'IR-7D',
    name: 'International Roaming 7 days',
    category: 'ROAMING',
    price: '₹1,499',
    status: 'ACTIVE',
  },
  {
    code: 'OTT-STREAM',
    name: 'Streaming Bundle',
    category: 'OTT',
    price: '₹149',
    status: 'ACTIVE',
  },
  { code: 'SMS-500', name: '500 SMS Pack', category: 'SMS', price: '₹29', status: 'DRAFT' },
];

export function AddonManagementPage() {
  return (
    <>
      <PageHeader
        title="Add-on Management"
        description="Manage data, voice, SMS, roaming and OTT add-on packs."
        actions={
          <Button icon={<Plus className="h-4 w-4" />} disabled>
            New add-on
          </Button>
        }
      />
      <PhaseNotice phase={5}>
        Add-on CRUD and plan-type applicability rules will be enabled.
      </PhaseNotice>
      <Card title="Add-ons">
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
            { key: 'cat', header: 'Category', render: (r) => r.category },
            { key: 'price', header: 'Price', render: (r) => r.price },
            { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
          ]}
        />
      </Card>
    </>
  );
}
