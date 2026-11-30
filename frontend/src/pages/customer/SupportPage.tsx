import { Send } from 'lucide-react';
import {
  Button,
  Card,
  DataTable,
  PageHeader,
  PhaseNotice,
  SelectField,
  StatusBadge,
  TextField,
} from '../../components/ui';

export function SupportPage() {
  return (
    <>
      <PageHeader title="Support" description="Raise a complaint or track your service requests." />
      <PhaseNotice phase={4}>
        Complaint creation and tracking with SLA updates will be enabled.
      </PhaseNotice>
      <div className="grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-2" title="Raise a complaint">
          <form className="space-y-4" onSubmit={(e) => e.preventDefault()}>
            <SelectField label="Category" disabled defaultValue="NETWORK">
              <option value="NETWORK">Network / coverage</option>
              <option value="BILLING">Billing</option>
              <option value="RECHARGE">Recharge</option>
            </SelectField>
            <TextField label="Subject" placeholder="Describe the issue briefly" disabled />
            <Button type="submit" disabled icon={<Send className="h-4 w-4" />}>
              Submit
            </Button>
          </form>
        </Card>
        <Card className="lg:col-span-3" title="My tickets">
          <DataTable
            rows={[
              {
                id: 'TKT-000001',
                subject: 'Slow mobile data in the evening',
                status: 'OPEN',
                updated: '2 days ago',
              },
            ]}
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
              { key: 'st', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
              { key: 'u', header: 'Updated', render: (r) => r.updated },
            ]}
          />
        </Card>
      </div>
    </>
  );
}
