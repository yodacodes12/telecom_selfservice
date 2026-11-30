import { Receipt, Zap } from 'lucide-react';
import { Button, Card, DataTable, PageHeader, PhaseNotice, StatusBadge } from '../../components/ui';

const PREVIEW_HISTORY = [
  {
    id: '1',
    ref: 'BILL-ACC-200002-CUR',
    kind: 'Bill',
    amount: '₹746.20',
    date: '05 Dec 2026',
    status: 'DUE',
  },
  {
    id: '2',
    ref: 'BILL-ACC-200002-PREV',
    kind: 'Bill',
    amount: '₹699.00',
    date: '05 Nov 2026',
    status: 'PAID',
  },
  {
    id: '3',
    ref: 'RCH-58213',
    kind: 'Recharge',
    amount: '₹299.00',
    date: '20 Nov 2026',
    status: 'COMPLETED',
  },
];

export function RechargeBillsPage() {
  return (
    <>
      <PageHeader
        title="Recharge & Bills"
        description="Recharge prepaid numbers and pay postpaid bills."
        actions={
          <>
            <Button variant="secondary" icon={<Receipt className="h-4 w-4" />} disabled>
              Pay bill
            </Button>
            <Button icon={<Zap className="h-4 w-4" />} disabled>
              Recharge
            </Button>
          </>
        }
      />
      <PhaseNotice phase={3}>
        Secure recharge and bill payment through the payment gateway will be enabled.
      </PhaseNotice>
      <Card title="Recent transactions">
        <DataTable
          rows={PREVIEW_HISTORY}
          rowKey={(r) => r.id}
          columns={[
            {
              key: 'ref',
              header: 'Reference',
              render: (r) => <span className="font-medium text-slate-900">{r.ref}</span>,
            },
            { key: 'kind', header: 'Type', render: (r) => r.kind },
            { key: 'date', header: 'Date', render: (r) => r.date },
            { key: 'amount', header: 'Amount', render: (r) => r.amount },
            { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
          ]}
        />
      </Card>
    </>
  );
}
