import { CalendarClock, Gauge, Phone, Smartphone, Wallet } from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  Card,
  ErrorState,
  PageHeader,
  SkeletonRows,
  StatCard,
  StatusBadge,
} from '../../components/ui';
import { useAsync } from '../../hooks/useAsync';
import { portalService } from '../../services/portalService';

export function CustomerDashboardPage() {
  const { data: profile, loading, error, reload } = useAsync(portalService.myProfile);
  const connections = profile?.accounts.flatMap((a) => a.connections) ?? [];

  return (
    <>
      <PageHeader
        title={profile ? `Hello, ${profile.firstName}` : 'Dashboard'}
        description="An overview of your connections, balances and upcoming payments."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Active connections"
          value={loading ? '—' : String(connections.filter((c) => c.status === 'ACTIVE').length)}
          icon={Smartphone}
          hint="Across all your accounts"
        />
        <StatCard
          label="Data left today"
          value="1.2 GB"
          icon={Gauge}
          tone="accent"
          progress={60}
          hint="Preview · live usage in Phase 2"
        />
        <StatCard
          label="Next bill due"
          value="₹ 746.20"
          icon={Wallet}
          tone="amber"
          hint="Preview · billing in Phase 3"
        />
        <StatCard
          label="Plan renews"
          value="18 days"
          icon={CalendarClock}
          tone="rose"
          hint="Preview"
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card
          className="lg:col-span-2"
          title="My connections"
          description="Live from your account"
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
          {error && <ErrorState message={error} onRetry={reload} />}
          {profile && (
            <ul className="divide-y divide-slate-100">
              {connections.map((c) => (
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
