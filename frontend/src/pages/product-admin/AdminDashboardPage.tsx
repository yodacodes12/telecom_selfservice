import { CalendarClock, FileEdit, Layers, PackagePlus, ShieldAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import { SystemHealthCard } from '../../components/SystemHealthCard';
import {
  Badge,
  Button,
  Card,
  ErrorState,
  LoadingState,
  PageHeader,
  StatCard,
  StatusBadge,
} from '../../components/ui';
import { useAsync } from '../../hooks/useAsync';
import { adminService } from '../../services/adminService';

export function AdminDashboardPage() {
  const { data, loading, error, reload } = useAsync(() => adminService.getDashboard(), []);

  const header = (
    <PageHeader
      title="Admin Dashboard"
      description="Live catalog overview, upcoming launches, goodwill threshold and recent audit activity."
      actions={
        <div className="flex flex-wrap gap-2">
          <Link to="/admin/plans">
            <Button size="sm">Manage Plans</Button>
          </Link>
          <Link to="/admin/launches">
            <Button size="sm" variant="secondary">
              Launch Simulator
            </Button>
          </Link>
        </div>
      }
    />
  );

  if (loading) {
    return (
      <>
        {header}
        <LoadingState label="Loading admin dashboard…" />
      </>
    );
  }
  if (error || !data) {
    return (
      <>
        {header}
        <ErrorState
          message={error ?? 'Could not load dashboard summary.'}
          onRetry={reload}
        />
      </>
    );
  }

  const { counts, goodwillApprovalThreshold, upcomingLaunches, recentChanges } = data;

  return (
    <>
      {header}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Active plans"
          value={String(counts.activePlans)}
          icon={Layers}
          hint={`${counts.prepaidActivePlans} prepaid · ${counts.postpaidActivePlans} postpaid`}
        />
        <StatCard
          label="Active add-ons"
          value={String(counts.activeAddOns)}
          icon={PackagePlus}
          tone="accent"
          hint={`${counts.draftAddOns} draft`}
        />
        <StatCard
          label="Drafts"
          value={String(counts.draftPlans)}
          icon={FileEdit}
          tone="amber"
          hint={`${counts.retiredPlans} retired plans`}
        />
        <StatCard
          label="Scheduled launches"
          value={String(counts.scheduledPlans)}
          icon={CalendarClock}
          tone="rose"
          hint={
            upcomingLaunches[0]?.launchAt
              ? `Next: ${upcomingLaunches[0].name} (${upcomingLaunches[0].launchAt.slice(0, 10)})`
              : 'No upcoming launches'
          }
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card
          className="lg:col-span-2"
          title="Recent catalog & system changes"
          description="Immutable audit trail of create, edit, retire, role and settings actions."
          actions={
            <Link to="/admin/audit-logs">
              <Button size="sm" variant="ghost">
                View all ({counts.auditEvents})
              </Button>
            </Link>
          }
        >
          {recentChanges.length === 0 ? (
            <p className="text-sm text-slate-500">No changes recorded yet.</p>
          ) : (
            <ul className="divide-y divide-slate-100 text-sm">
              {recentChanges.map((entry) => (
                <li key={entry.id} className="flex items-start justify-between gap-4 py-3">
                  <div>
                    <p className="font-medium text-slate-800">{entry.summary}</p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {entry.actorName} · {entry.action.replace(/_/g, ' ')} ·{' '}
                      {new Date(entry.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <Badge tone="neutral">{entry.entityType}</Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <div className="space-y-6">
          <Card
            title="Goodwill Approval Threshold"
            description="Credits above this amount require supervisor approval (Module 5)."
            actions={
              <Link to="/admin/settings">
                <Button size="sm" variant="secondary">
                  Configure
                </Button>
              </Link>
            }
          >
            <div className="flex items-center gap-3">
              <span className="grid h-10 w-10 place-items-center rounded-lg bg-amber-50 text-amber-600">
                <ShieldAlert className="h-5 w-5" />
              </span>
              <div>
                <p className="text-2xl font-semibold text-slate-900">
                  ₹{goodwillApprovalThreshold}
                </p>
                <p className="text-xs text-slate-500">Shared via /api/v1/admin/settings</p>
              </div>
            </div>
          </Card>

          <Card title="Upcoming Launches">
            {upcomingLaunches.length === 0 ? (
              <p className="text-sm text-slate-500">No future-dated plans scheduled.</p>
            ) : (
              <ul className="space-y-3 text-sm">
                {upcomingLaunches.map((plan) => (
                  <li key={plan.id} className="flex items-center justify-between gap-2">
                    <div>
                      <p className="font-medium text-slate-800">{plan.name}</p>
                      <p className="text-xs text-slate-500">
                        Launch: {plan.launchAt?.slice(0, 10)} · ₹{plan.price}
                      </p>
                    </div>
                    <StatusBadge status={plan.status} />
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <SystemHealthCard />
        </div>
      </div>
    </>
  );
}
