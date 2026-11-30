import { CalendarClock, FileEdit, Layers, PackagePlus } from 'lucide-react';
import { SystemHealthCard } from '../../components/SystemHealthCard';
import { Card, PageHeader, PhaseNotice, StatCard } from '../../components/ui';

export function AdminDashboardPage() {
  return (
    <>
      <PageHeader
        title="Admin Dashboard"
        description="Product catalog overview and upcoming launches."
      />
      <PhaseNotice phase={5}>
        Catalog KPIs, plan performance analytics and launch tracking will be connected.
      </PhaseNotice>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Active plans" value="7" icon={Layers} hint="4 prepaid · 3 postpaid" />
        <StatCard label="Active add-ons" value="4" icon={PackagePlus} tone="accent" />
        <StatCard label="Drafts" value="2" icon={FileEdit} tone="amber" />
        <StatCard
          label="Scheduled launches"
          value="1"
          icon={CalendarClock}
          tone="rose"
          hint="5G Booster 28 in 14 days"
        />
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2" title="Recent catalog activity">
          <ul className="divide-y divide-slate-100 text-sm">
            {[
              'Plan “5G Booster 28” scheduled for launch',
              'Draft “Student Lite” created with eligibility rules',
              'Add-on “500 SMS Pack” saved as draft',
            ].map((e) => (
              <li key={e} className="py-3 text-slate-700">
                {e}
              </li>
            ))}
          </ul>
        </Card>
        <SystemHealthCard />
      </div>
    </>
  );
}
