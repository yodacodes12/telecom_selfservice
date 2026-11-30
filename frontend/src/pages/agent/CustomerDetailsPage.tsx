import { Card, PageHeader, PhaseNotice, StatusBadge } from '../../components/ui';

const SECTIONS = [
  {
    title: 'Profile & KYC',
    items: [
      ['Name', 'Aarav Sharma'],
      ['Customer no.', 'CUST-100001'],
      ['KYC', 'COMPLETED'],
    ],
  },
  {
    title: 'Connections',
    items: [
      ['+919000000001', 'ACTIVE'],
      ['Plan', 'Smart 28 (₹299)'],
    ],
  },
  {
    title: 'Billing',
    items: [
      ['Account', 'ACC-200001 · Prepaid'],
      ['Balance', '₹150.00'],
    ],
  },
];

export function CustomerDetailsPage() {
  return (
    <>
      <PageHeader title="Customer Details" description="A 360° view of the selected customer." />
      <PhaseNotice phase={4}>
        Opening a customer from search will load their profile, connections, usage, bills and
        interaction timeline.
      </PhaseNotice>
      <div className="grid gap-6 md:grid-cols-3">
        {SECTIONS.map((s) => (
          <Card key={s.title} title={s.title}>
            <dl className="space-y-3 text-sm">
              {s.items.map(([k, v]) => (
                <div key={k} className="flex justify-between gap-3">
                  <dt className="text-slate-500">{k}</dt>
                  <dd className="font-medium text-slate-800">
                    {/^[A-Z_]+$/.test(v) ? <StatusBadge status={v} /> : v}
                  </dd>
                </div>
              ))}
            </dl>
          </Card>
        ))}
      </div>
      <Card className="mt-6" title="Interaction timeline">
        <ol className="relative space-y-5 border-l border-slate-200 pl-5 text-sm">
          {[
            'Complaint TKT-000001 raised — slow data',
            'Recharge ₹299 successful',
            'Plan changed to Smart 28',
          ].map((e, i) => (
            <li key={e}>
              <span className="absolute -left-1.5 mt-1.5 h-3 w-3 rounded-full border-2 border-white bg-brand-500" />
              <p className="font-medium text-slate-800">{e}</p>
              <p className="text-xs text-slate-500">{i + 1} day(s) ago · preview</p>
            </li>
          ))}
        </ol>
      </Card>
    </>
  );
}
