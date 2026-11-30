import { CalendarClock } from 'lucide-react';
import { Card, PageHeader, PhaseNotice, StatusBadge } from '../../components/ui';

const LAUNCHES = [
  { name: '5G Booster 28', code: 'PRE-349-5G', when: 'in 14 days', status: 'SCHEDULED' },
  {
    name: 'Postpaid Essential (price revision)',
    code: 'POST-399',
    when: 'in 30 days',
    status: 'DRAFT',
  },
];

export function ScheduledLaunchesPage() {
  return (
    <>
      <PageHeader
        title="Scheduled Launches"
        description="Plan and add-on launches and retirements scheduled for the future."
      />
      <PhaseNotice phase={5}>
        Scheduling, automatic go-live/retire jobs and customer notifications will be enabled.
      </PhaseNotice>
      <div className="grid gap-4 md:grid-cols-2">
        {LAUNCHES.map((l) => (
          <Card key={l.code} bodyClassName="flex items-start gap-4 p-5">
            <span className="grid h-11 w-11 place-items-center rounded-lg bg-brand-50 text-brand-600">
              <CalendarClock className="h-5 w-5" />
            </span>
            <div className="flex-1">
              <p className="font-medium text-slate-900">{l.name}</p>
              <p className="text-xs text-slate-500">
                {l.code} · goes live {l.when}
              </p>
            </div>
            <StatusBadge status={l.status} />
          </Card>
        ))}
      </div>
    </>
  );
}
