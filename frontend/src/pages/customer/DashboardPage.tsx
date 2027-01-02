import { clsx } from 'clsx';
import { AlertTriangle, CalendarClock, Layers, Phone, Wallet } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { SAMPLE_PROFILE, SAMPLE_SUMMARIES } from '../../components/customer/sampleData';
import { UsageMeter } from '../../components/customer/UsageMeter';
import {
  Card,
  EmptyState,
  ErrorState,
  PageHeader,
  SkeletonRows,
  StatCard,
  StatusBadge,
} from '../../components/ui';
import { useAsync } from '../../hooks/useAsync';
import { useSampleMode } from '../../hooks/useSampleMode';
import { portalService } from '../../services/portalService';
import type { CustomerProfile, UsageSummary } from '../../types/api';

const inr = (amount: number) =>
  amount.toLocaleString('en-IN', { style: 'currency', currency: 'INR' });
const shortDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

type Line = CustomerProfile['accounts'][number]['connections'][number];

function pickDefault(lines: Line[]): string | null {
  return (lines.find((l) => l.status === 'ACTIVE') ?? lines[0])?.id ?? null;
}

function BalanceCard({ summary }: { summary: UsageSummary }) {
  const { account } = summary;
  if (account.type === 'POSTPAID') {
    return (
      <StatCard
        label="Amount due"
        value={inr(account.balance)}
        icon={Wallet}
        tone="amber"
        hint={
          account.nextBillDate
            ? `Next bill on ${shortDate(account.nextBillDate)}`
            : `Postpaid · ${account.accountNumber}`
        }
      />
    );
  }
  return (
    <StatCard
      label="Balance"
      value={inr(account.balance)}
      icon={Wallet}
      hint={`Prepaid wallet · ${account.accountNumber}`}
    />
  );
}

function PlanCard({ summary }: { summary: UsageSummary }) {
  const { plan } = summary;
  return (
    <StatCard
      label="Current plan"
      value={plan ? plan.name : 'No active plan'}
      icon={Layers}
      tone="accent"
      hint={
        plan ? `${inr(plan.price)} · ${plan.validityDays} days` : 'Choose a plan to get started'
      }
    />
  );
}

function ValidityCard({ summary }: { summary: UsageSummary }) {
  const { validity, plan } = summary;
  if (!validity) {
    return <StatCard label="Validity" value="—" icon={CalendarClock} tone="rose" hint="No plan" />;
  }
  if (validity.daysLeft === null) {
    return (
      <StatCard
        label="Validity"
        value={validity.autoRenew ? 'Renews monthly' : 'Ongoing'}
        icon={CalendarClock}
        tone="accent"
        hint={`Active since ${shortDate(validity.startsAt)}`}
      />
    );
  }
  const total = plan?.validityDays ?? validity.daysLeft;
  const endingSoon = validity.daysLeft <= 3;
  return (
    <StatCard
      label="Validity"
      value={`${validity.daysLeft} ${validity.daysLeft === 1 ? 'day' : 'days'} left`}
      icon={CalendarClock}
      tone={endingSoon ? 'rose' : 'brand'}
      progress={total > 0 ? Math.round((validity.daysLeft / total) * 100) : 0}
      hint={
        validity.endsAt
          ? `${endingSoon ? 'Ends soon · ' : 'Ends '}${shortDate(validity.endsAt)}`
          : undefined
      }
    />
  );
}

function UsageAlerts({ summary }: { summary: UsageSummary }) {
  const flagged = summary.usage.filter((m) => m.level !== 'NORMAL');
  if (!flagged.length) return null;
  const exhausted = flagged.some((m) => m.level === 'EXHAUSTED');
  const names = { DATA: 'data', VOICE: 'calls', SMS: 'SMS' } as const;
  return (
    <div
      role="status"
      className={clsx(
        'mt-6 flex items-start gap-3 rounded-xl border px-4 py-3 text-sm',
        exhausted
          ? 'border-rose-200 bg-rose-50 text-rose-800'
          : 'border-amber-200 bg-amber-50 text-amber-800',
      )}
    >
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
      <ul className="space-y-0.5">
        {flagged.map((m) => (
          <li key={m.type}>
            {m.level === 'EXHAUSTED'
              ? `You have used all of your ${names[m.type]} allowance.`
              : `You have used ${m.percent}% of your ${names[m.type]} allowance.`}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function CustomerDashboardPage() {
  const sample = useSampleMode();
  const profileState = useAsync<CustomerProfile>(
    () => (sample ? Promise.resolve(SAMPLE_PROFILE) : portalService.myProfile()),
    [sample],
  );
  const { data: profile, loading, error, reload } = profileState;
  const lines = profile?.accounts.flatMap((a) => a.connections) ?? [];

  const [chosen, setChosen] = useState<string | null>(null);
  const selectedId = lines.some((l) => l.id === chosen) ? chosen : pickDefault(lines);

  const summaryState = useAsync<UsageSummary | null>(() => {
    if (!selectedId) return Promise.resolve(null);
    if (sample) return Promise.resolve(SAMPLE_SUMMARIES[selectedId] ?? null);
    return portalService.usageSummary(selectedId);
  }, [selectedId, sample]);
  const summary = summaryState.data;

  return (
    <>
      <PageHeader
        title={profile ? `Hello, ${profile.firstName}` : 'Dashboard'}
        description="Your balance, plan validity and usage at a glance."
      />

      {error && <ErrorState message={error} onRetry={reload} />}

      {profile && lines.length === 0 && (
        <Card>
          <EmptyState
            title="No mobile numbers yet"
            description="Add a connection to see its balance, plan and usage here."
            action={
              <Link to="/customer/connections" className="text-sm font-medium text-brand-700">
                Manage connections →
              </Link>
            }
          />
        </Card>
      )}

      {lines.length > 1 && (
        <div
          role="group"
          aria-label="Choose a number"
          className="mb-6 flex gap-2 overflow-x-auto pb-1"
        >
          {lines.map((l) => (
            <button
              key={l.id}
              type="button"
              aria-pressed={l.id === selectedId}
              onClick={() => setChosen(l.id)}
              className={clsx(
                'shrink-0 rounded-lg border px-3 py-2 text-left text-sm transition-colors',
                l.id === selectedId
                  ? 'border-brand-500 bg-brand-50 text-brand-800'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300',
              )}
            >
              <span className="block font-medium">{l.msisdn}</span>
              <span className="block text-xs text-slate-500">
                {l.nickname ?? 'Connection'} · {l.type.toLowerCase()}
              </span>
            </button>
          ))}
        </div>
      )}

      {selectedId && (
        <section aria-label="Usage summary">
          {summaryState.loading && (
            <Card>
              <SkeletonRows rows={3} />
            </Card>
          )}
          {summaryState.error && (
            <ErrorState message={summaryState.error} onRetry={summaryState.reload} />
          )}
          {summary && (
            <>
              <div className="grid gap-4 sm:grid-cols-3">
                <BalanceCard summary={summary} />
                <PlanCard summary={summary} />
                <ValidityCard summary={summary} />
              </div>
              <UsageAlerts summary={summary} />
              <div className="mt-6 grid gap-4 sm:grid-cols-3">
                {summary.usage.map((m) => (
                  <UsageMeter key={m.type} meter={m} />
                ))}
              </div>
              <p className="mt-2 text-right text-xs text-slate-400">
                Updated {new Date(summary.asOf).toLocaleString('en-IN')} ·{' '}
                <Link to="/customer/usage" className="text-brand-600 hover:text-brand-700">
                  Usage history
                </Link>
              </p>
            </>
          )}
        </section>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card
          className="lg:col-span-2"
          title="My connections"
          description={sample ? 'Sample data' : 'Live from your account'}
          actions={
            <Link
              to="/customer/connections"
              className="text-sm font-medium text-brand-600 hover:text-brand-700"
            >
              View all
            </Link>
          }
        >
          {loading && <SkeletonRows rows={3} />}
          {profile && (
            <ul className="divide-y divide-slate-100">
              {lines.map((c) => (
                <li key={c.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="flex items-center gap-3">
                    <span className="grid h-9 w-9 place-items-center rounded-lg bg-slate-100 text-slate-600">
                      <Phone className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="text-sm font-medium text-slate-900">{c.msisdn}</p>
                      <p className="text-xs text-slate-500">
                        {c.nickname ?? 'Connection'} · {c.type.toLowerCase()}
                      </p>
                    </div>
                  </div>
                  <StatusBadge status={c.status} />
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title="Profile">
          {loading && <SkeletonRows rows={4} />}
          {profile && (
            <dl className="space-y-3 text-sm">
              {[
                ['Customer no.', profile.customerNumber],
                ['Email', profile.email],
                ['Location', [profile.city, profile.state].filter(Boolean).join(', ')],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-3">
                  <dt className="text-slate-500">{k}</dt>
                  <dd className="truncate font-medium text-slate-800">{v}</dd>
                </div>
              ))}
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500">KYC</dt>
                <dd>
                  <StatusBadge status={profile.kycVerified ? 'COMPLETED' : 'PENDING'} />
                </dd>
              </div>
            </dl>
          )}
          <Link
            to="/customer/connections"
            className="mt-4 block text-sm font-medium text-brand-700"
          >
            Edit profile and manage SIMs →
          </Link>
        </Card>
      </div>
    </>
  );
}
