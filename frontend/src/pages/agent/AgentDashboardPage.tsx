import { Clock, Gift, MessageSquareWarning, Users } from 'lucide-react';
import { SystemHealthCard } from '../../components/SystemHealthCard';
import {
  Card,
  DataTable,
  PageHeader,
  PhaseNotice,
  StatCard,
  StatusBadge,
} from '../../components/ui';
import { useAuth } from '../../hooks/useAuth';

const QUEUE = [
  {
    id: 'TKT-000001',
    customer: 'Aarav Sharma',
    subject: 'Slow mobile data in the evening',
    priority: 'MEDIUM',
    sla: 'in 2 days',
  },
  {
    id: 'SR-000001',
    customer: 'Diya Menon',
    subject: 'SIM replacement',
    priority: 'LOW',
    sla: 'in 4 days',
  },
];

export function AgentDashboardPage() {
  const { user } = useAuth();
  return (
    <>
      <PageHeader
        title="Agent Dashboard"
        description={`Signed in as ${user?.fullName}${user?.role === 'SUPERVISOR' ? ' (supervisor)' : ''}.`}
      />
      <PhaseNotice phase={4}>
        Live queues, SLA timers and KPIs will be wired to the ticketing module.
      </PhaseNotice>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Open complaints" value="12" icon={MessageSquareWarning} tone="rose" />
        <StatCard label="Customers served today" value="27" icon={Users} />
        <StatCard label="Avg. handling time" value="6m 40s" icon={Clock} tone="accent" />
        <StatCard label="Credits pending" value="3" icon={Gift} tone="amber" />
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2" title="My work queue">
          <DataTable
            rows={QUEUE}
            rowKey={(r) => r.id}
            columns={[
              {
                key: 'id',
                header: 'Reference',
                render: (r) => <span className="font-medium text-slate-900">{r.id}</span>,
              },
              { key: 'c', header: 'Customer', render: (r) => r.customer },
              {
                key: 's',
                header: 'Subject',
                render: (r) => r.subject,
                className: 'px-5 py-3 text-slate-700',
              },
              { key: 'p', header: 'Priority', render: (r) => <StatusBadge status={r.priority} /> },
              { key: 'sla', header: 'SLA', render: (r) => r.sla },
            ]}
          />
        </Card>
        <SystemHealthCard />
      </div>
    </>
  );
}
