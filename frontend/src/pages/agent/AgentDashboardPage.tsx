import {
  ArrowRight,
  CheckCircle2,
  Clock,
  FolderOpen,
  MessageSquareWarning,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  CareCategoryTag,
  CarePreviewBanner,
  CarePriorityBadge,
  CareShell,
  CareStatCard,
  CareStatusBadge,
} from '../../components/care/CareUI';
import { SAMPLE_TICKETS } from '../../components/care/sampleData';
import { SystemHealthCard } from '../../components/SystemHealthCard';
import { Card, DataTable, PageHeader } from '../../components/ui';
import { useAuth } from '../../hooks/useAuth';

export function AgentDashboardPage() {
  const { user } = useAuth();
  const totalComplaints = SAMPLE_TICKETS.length;
  const openCount = SAMPLE_TICKETS.filter((t) => t.status === 'OPEN').length;
  const inProgressCount = SAMPLE_TICKETS.filter((t) => t.status === 'IN_PROGRESS').length;
  const resolvedCount = SAMPLE_TICKETS.filter((t) => t.status === 'RESOLVED').length;

  return (
    <CareShell>
      <PageHeader
        title="Agent Dashboard"
        description={`Welcome, ${user?.fullName ?? 'Care Agent'}${user?.role === 'SUPERVISOR' ? ' (Supervisor)' : ''}. Overview of complaint queues and support activity.`}
        actions={
          <Link
            to="/agent/complaints"
            className="care-btn-primary inline-flex h-10 items-center gap-2 rounded-lg px-4 text-sm font-medium shadow-sm transition-colors"
          >
            View Complaints
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        }
      />

      <CarePreviewBanner>
        KPI figures and complaint rows below use static sample data for the Zeroth Review. Live
        database metrics, SLA timers, and real-time queue APIs will be added in upcoming reviews.
      </CarePreviewBanner>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <CareStatCard
          label="Total Complaints"
          value={totalComplaints}
          hint="Sample tickets across all statuses"
          icon={MessageSquareWarning}
          tone="indigo"
        />
        <CareStatCard
          label="Open"
          value={openCount}
          hint="Awaiting initial agent action"
          icon={FolderOpen}
          tone="amber"
        />
        <CareStatCard
          label="In Progress"
          value={inProgressCount}
          hint="Currently under investigation"
          icon={Clock}
          tone="sky"
        />
        <CareStatCard
          label="Resolved"
          value={resolvedCount}
          hint="Completed sample complaints"
          icon={CheckCircle2}
          tone="emerald"
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card
          className="lg:col-span-2"
          title="Recent sample complaints"
          description="Snapshot of customer issues with priority and status indicators."
          actions={
            <Link
              to="/agent/complaints"
              className="text-sm font-medium text-[#4338CA] hover:text-[#3730A3]"
            >
              Manage queue
            </Link>
          }
        >
          <DataTable
            rows={SAMPLE_TICKETS.slice(0, 5)}
            rowKey={(r) => r.id}
            caption="Sample complaints overview"
            columns={[
              {
                key: 'id',
                header: 'Ticket ID',
                render: (r) => (
                  <span className="care-tabular font-semibold text-[#0F172A]">
                    {r.ticketNumber}
                  </span>
                ),
              },
              {
                key: 'customer',
                header: 'Customer',
                render: (r) => <span className="font-medium text-[#0F172A]">{r.customerName}</span>,
              },
              {
                key: 'subject',
                header: 'Subject',
                className: 'min-w-[180px] px-5 py-3 text-[#475569]',
                render: (r) => r.subject,
              },
              {
                key: 'category',
                header: 'Category',
                render: (r) => <CareCategoryTag category={r.category} />,
              },
              {
                key: 'priority',
                header: 'Priority',
                render: (r) => <CarePriorityBadge priority={r.priority} />,
              },
              {
                key: 'status',
                header: 'Status',
                render: (r) => <CareStatusBadge status={r.status} />,
              },
            ]}
          />
        </Card>

        <div className="space-y-6">
          <Card title="Quick care links" description="Navigate Module 5 foundation screens.">
            <ul className="space-y-2 text-sm">
              {[
                { label: 'Service Requests', to: '/agent/service-requests' },
                { label: 'Customer Search', to: '/agent/customers' },
                { label: 'Customer 360° View', to: '/agent/customers/details' },
                { label: 'Goodwill Credits', to: '/agent/goodwill-credits' },
              ].map((item) => (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    className="flex items-center justify-between rounded-lg border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 font-medium text-[#0F172A] transition-colors hover:border-indigo-200 hover:bg-[#EEF2FF] hover:text-[#3730A3]"
                  >
                    {item.label}
                    <ArrowRight className="h-4 w-4 text-[#475569]" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          </Card>

          <SystemHealthCard />
        </div>
      </div>
    </CareShell>
  );
}
