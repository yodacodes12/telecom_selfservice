import { useState, type FormEvent } from 'react';
import { AlertTriangle, CalendarClock, Play, TrendingUp, Users } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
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
        <div className="mb-6 space-y-5">
          {/* Showpiece Simulator Highlight Banner */}
          <div className="rounded-xl border border-[#BAE6FD] bg-[#F0F9FF] p-6">
            <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
              <div>
                <span className="inline-flex items-center rounded-full bg-[#0284C7] px-2.5 py-0.5 text-xs font-semibold text-white">
                  Launch Simulation · {simResult.planName}
                </span>
                <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-[#475569]">
                  Eligible Sample Customers
                </p>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="tabular-nums text-5xl font-bold text-[#0F172A]">
                    {simResult.eligibleCount}
                  </span>
                  <span className="tabular-nums text-lg font-medium text-[#475569]">
                    / {simResult.totalCustomers} ({simResult.eligibilityRatePct}%)
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                <div className="rounded-lg bg-white p-3.5 shadow-sm ring-1 ring-slate-200">
                  <p className="text-xs text-[#475569]">Excluded</p>
                  <p className="mt-1 tabular-nums text-2xl font-bold text-[#B91C1C]">
                    {simResult.ineligibleCount}
                  </p>
                </div>
                <div className="rounded-lg bg-white p-3.5 shadow-sm ring-1 ring-slate-200">
                  <p className="text-xs text-[#475569]">Switchers ({simResult.switchingRatePct}%)</p>
                  <p className="mt-1 tabular-nums text-2xl font-bold text-[#4338CA]">
                    {simResult.projectedSwitchers}
                  </p>
                </div>
                <div className="col-span-2 rounded-lg bg-white p-3.5 shadow-sm ring-1 ring-slate-200 sm:col-span-1">
                  <p className="text-xs text-[#475569]">Monthly Revenue Δ</p>
                  <p
                    className={`mt-1 tabular-nums text-2xl font-bold ${
                      simResult.projectedMonthlyRevenueDelta >= 0
                        ? 'text-[#15803D]'
                        : 'text-[#B91C1C]'
                    }`}
                  >
                    {simResult.projectedMonthlyRevenueDelta >= 0 ? '+' : ''}₹
                    {simResult.projectedMonthlyRevenueDelta}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-5 h-3 w-full overflow-hidden rounded-full bg-white ring-1 ring-[#BAE6FD]">
              <div
                className="h-full rounded-full bg-[#4338CA] transition-all"
                style={{ width: `${Math.min(100, Math.max(0, simResult.eligibilityRatePct))}%` }}
                aria-label={`${simResult.eligibilityRatePct}% eligible`}
              />
            </div>
          </div>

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
              label="Annualized revenue Δ"
              value={`${simResult.projectedAnnualRevenueDelta >= 0 ? '+' : ''}₹${simResult.projectedAnnualRevenueDelta}`}
              hint={`Monthly: ₹${simResult.projectedMonthlyRevenueDelta}`}
              icon={TrendingUp}
              tone={simResult.projectedAnnualRevenueDelta >= 0 ? 'accent' : 'rose'}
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
            <Card
              title="Exclusions by Rule"
              description="Interactive chart showing how many sample customers each rule excludes."
            >
              {simResult.exclusionsByRule.length === 0 ? (
                <p className="text-sm text-[#475569]">All sample customers are eligible.</p>
              ) : (
                <div className="h-60 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={simResult.exclusionsByRule}
                      layout="vertical"
                      margin={{ top: 4, right: 20, left: 16, bottom: 4 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                      <XAxis
                        type="number"
                        allowDecimals={false}
                        domain={[0, simResult.totalCustomers]}
                        tick={{ fontSize: 12, fill: '#475569' }}
                      />
                      <YAxis
                        type="category"
                        dataKey="label"
                        width={145}
                        tick={{ fontSize: 12, fill: '#0F172A' }}
                      />
                      <Tooltip />
                      <Bar
                        dataKey="excludedCount"
                        name="Excluded customers"
                        fill="#0284C7"
                        radius={[0, 6, 6, 0]}
                        barSize={22}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </Card>

            <Card title="Overlapping Plans">
              {simResult.overlappingPlans.length === 0 ? (
                <p className="text-sm text-[#566173]">No closely overlapping plans detected.</p>
              ) : (
                <ul className="divide-y divide-slate-100 text-sm">
                  {simResult.overlappingPlans.map((op) => (
                    <li key={op.id} className="py-2.5">
                      <p className="tabular-nums font-medium text-[#14263D]">
                        {op.name} (₹{op.price})
                      </p>
                      <p className="text-xs text-[#566173]">{op.reason}</p>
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
