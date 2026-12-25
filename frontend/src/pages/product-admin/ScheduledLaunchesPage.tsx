import { useState, type FormEvent } from 'react';
import { AlertTriangle, CalendarClock, Play, TrendingUp, Users } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  DataTable,
  ErrorState,
  LoadingState,
  PageHeader,
  SelectField,
  StatCard,
  StatusBadge,
  TextField,
  type Column,
} from '../../components/ui';
import { useAsync } from '../../hooks/useAsync';
import { useNotify } from '../../hooks/useNotify';
import { adminService } from '../../services/adminService';
import { getErrorMessage } from '../../services/api';
import type { AdminPlan, LaunchSimulationResult } from '../../types/admin';

export function ScheduledLaunchesPage() {
  const notify = useNotify();
  const { data: plans, loading, error, reload } = useAsync(() => adminService.listPlans(), []);
  const { data: catalog, reload: reloadCatalog } = useAsync(() => adminService.listCatalog(), []);

  const [schedulePlanId, setSchedulePlanId] = useState('');
  const [launchDate, setLaunchDate] = useState('');
  const [scheduling, setScheduling] = useState(false);

  const [simPlanId, setSimPlanId] = useState('');
  const [switchingRate, setSwitchingRate] = useState('20');
  const [simResult, setSimResult] = useState<LaunchSimulationResult | null>(null);
  const [simulating, setSimulating] = useState(false);

  const activeSchedulePlanId = schedulePlanId || plans?.[0]?.id || '';
  const activeSimPlanId = simPlanId || plans?.[0]?.id || '';

  const handleSchedule = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeSchedulePlanId || !launchDate) return;
    setScheduling(true);
    try {
      await adminService.scheduleLaunch(
        activeSchedulePlanId,
        new Date(`${launchDate}T00:00:00.000Z`).toISOString(),
      );
      notify(
        'success',
        'Launch date updated. Future plans stay hidden from catalog until that date.',
      );
      reload();
      reloadCatalog();
    } catch (err) {
      notify('error', getErrorMessage(err));
    } finally {
      setScheduling(false);
    }
  };

  const handleSimulate = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeSimPlanId) return;
    setSimulating(true);
    try {
      const result = await adminService.simulateLaunch({
        planId: activeSimPlanId,
        switchingRatePct: Number(switchingRate),
      });
      setSimResult(result);
    } catch (err) {
      notify('error', getErrorMessage(err));
    } finally {
      setSimulating(false);
    }
  };

  if (loading) return <LoadingState label="Loading launches & simulator…" />;
  if (error || !plans) return <ErrorState message={error ?? 'Failed to load plans'} onRetry={reload} />;

  const scheduledPlans = plans.filter((p) => p.status === 'SCHEDULED' || p.launchAt);

  const scheduleColumns: Column<AdminPlan>[] = [
    { key: 'name', header: 'Plan', render: (p) => <span className="font-medium">{p.name}</span> },
    { key: 'type', header: 'Type', render: (p) => <Badge tone="brand">{p.type}</Badge> },
    { key: 'price', header: 'Price', render: (p) => `₹${p.price}` },
    { key: 'status', header: 'Status', render: (p) => <StatusBadge status={p.status} /> },
    {
      key: 'launchAt',
      header: 'Launch Date',
      render: (p) => (p.launchAt ? p.launchAt.slice(0, 10) : '—'),
    },
    {
      key: 'visible',
      header: 'Visible in Catalog',
      render: (p) => {
        const isLive = Boolean(catalog?.some((c) => c.id === p.id));
        return (
          <Badge tone={isLive ? 'success' : 'warning'}>
            {isLive ? 'Live now' : 'Hidden until launch'}
          </Badge>
        );
      },
    },
  ];

  return (
    <>
      <PageHeader
        title="Launches & Simulator"
        description="Schedule future-dated launches (AC-07) and simulate eligibility, conflicts and revenue impact before publishing."
      />

      <div className="mb-6 grid gap-6 lg:grid-cols-2">
        <Card
          title="Schedule a Plan Launch"
          description="Plans with a future launch date are hidden from /admin/catalog until that date arrives."
        >
          <form onSubmit={handleSchedule} className="space-y-4">
            <SelectField
              label="Plan"
              value={activeSchedulePlanId}
              onChange={(e) => setSchedulePlanId(e.target.value)}
            >
              {plans.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.status}) — ₹{p.price}
                </option>
              ))}
            </SelectField>
            <TextField
              label="Launch date"
              type="date"
              value={launchDate}
              onChange={(e) => setLaunchDate(e.target.value)}
              required
            />
            <Button
              type="submit"
              loading={scheduling}
              icon={<CalendarClock className="h-4 w-4" />}
            >
              Save Launch Schedule
            </Button>
          </form>
        </Card>

        <Card
          title="Plan Launch Simulator"
          description="Estimate eligible sample customers, rule exclusions, conflicts and revenue impact."
        >
          <form onSubmit={handleSimulate} className="space-y-4">
            <SelectField
              label="Plan to simulate"
              value={activeSimPlanId}
              onChange={(e) => setSimPlanId(e.target.value)}
            >
              {plans.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.type}) — ₹{p.price}
                </option>
              ))}
            </SelectField>
            <TextField
              label="Assumed switching rate (%)"
              type="number"
              min="0"
              max="100"
              value={switchingRate}
              onChange={(e) => setSwitchingRate(e.target.value)}
              required
            />
            <Button type="submit" loading={simulating} icon={<Play className="h-4 w-4" />}>
              Run Simulation
            </Button>
          </form>
        </Card>
      </div>

      {simResult && (
        <div className="mb-6 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Eligible customers"
              value={`${simResult.eligibleCount} / ${simResult.totalCustomers}`}
              hint={`${simResult.eligibilityRatePct}% of sample base`}
              icon={Users}
              progress={simResult.eligibilityRatePct}
            />
            <StatCard
              label="Excluded customers"
              value={String(simResult.ineligibleCount)}
              hint={`${simResult.exclusionsByRule.length} active exclusion rule(s)`}
              icon={AlertTriangle}
              tone="amber"
            />
            <StatCard
              label="Projected switchers"
              value={String(simResult.projectedSwitchers)}
              hint={`At ${simResult.switchingRatePct}% switching rate`}
              icon={TrendingUp}
              tone="accent"
            />
            <StatCard
              label="Monthly revenue delta"
              value={`${simResult.projectedMonthlyRevenueDelta >= 0 ? '+' : ''}₹${simResult.projectedMonthlyRevenueDelta}`}
              hint={`Annualized: ₹${simResult.projectedAnnualRevenueDelta}`}
              icon={TrendingUp}
              tone={simResult.projectedMonthlyRevenueDelta >= 0 ? 'accent' : 'rose'}
            />
          </div>

          {simResult.conflicts.length > 0 && (
            <Card title="Rule Conflicts / Unsatisfiable Rules">
              <ul className="space-y-2 text-sm">
                {simResult.conflicts.map((c) => (
                  <li
                    key={c.message}
                    className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-rose-800"
                  >
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{c.message}</span>
                  </li>
                ))}
              </ul>
            </Card>
          )}

          <div className="grid gap-6 lg:grid-cols-2">
            <Card title="Exclusions by Rule">
              {simResult.exclusionsByRule.length === 0 ? (
                <p className="text-sm text-slate-500">All sample customers are eligible.</p>
              ) : (
                <ul className="divide-y divide-slate-100 text-sm">
                  {simResult.exclusionsByRule.map((ex) => (
                    <li key={ex.rule} className="flex items-center justify-between py-2.5">
                      <span className="text-slate-700">{ex.label}</span>
                      <Badge tone="warning">{ex.excludedCount} excluded</Badge>
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <Card title="Overlapping Plans">
              {simResult.overlappingPlans.length === 0 ? (
                <p className="text-sm text-slate-500">No closely overlapping plans detected.</p>
              ) : (
                <ul className="divide-y divide-slate-100 text-sm">
                  {simResult.overlappingPlans.map((op) => (
                    <li key={op.id} className="py-2.5">
                      <p className="font-medium text-slate-900">
                        {op.name} (₹{op.price})
                      </p>
                      <p className="text-xs text-slate-500">{op.reason}</p>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>
        </div>
      )}

      <Card
        title="Launch Schedule & Catalog Visibility"
        description={`Currently visible in /admin/catalog: ${catalog?.length ?? 0} plan(s).`}
      >
        <DataTable columns={scheduleColumns} rows={scheduledPlans} rowKey={(p) => p.id} />
      </Card>
    </>
  );
}
