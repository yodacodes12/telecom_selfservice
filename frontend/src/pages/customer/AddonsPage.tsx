import { Globe2, Gauge, MessageSquare, Tv } from 'lucide-react';
import { Card, PageHeader, PhaseNotice } from '../../components/ui';

const PREVIEW = [
  { name: '10 GB Data Pack', price: '₹98', validity: '30 days', icon: Gauge },
  { name: 'Unlimited Day Pass', price: '₹49', validity: '1 day', icon: Gauge },
  { name: 'International Roaming', price: '₹1,499', validity: '7 days', icon: Globe2 },
  { name: 'Streaming Bundle', price: '₹149', validity: '30 days', icon: Tv },
  { name: '500 SMS Pack', price: '₹29', validity: '28 days', icon: MessageSquare },
];

export function AddonsPage() {
  return (
    <>
      <PageHeader
        title="Add-ons"
        description="Top up data, roaming, SMS and entertainment on any connection."
      />
      <PhaseNotice phase={3}>
        Eligibility-aware add-on purchase and cancellation will be enabled.
      </PhaseNotice>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {PREVIEW.map(({ name, price, validity, icon: Icon }) => (
          <Card key={name} bodyClassName="flex items-center gap-4 p-5">
            <span className="grid h-11 w-11 place-items-center rounded-lg bg-teal-50 text-teal-600">
              <Icon className="h-5 w-5" />
            </span>
            <div className="flex-1">
              <p className="font-medium text-slate-900">{name}</p>
              <p className="text-xs text-slate-500">{validity}</p>
            </div>
            <p className="font-semibold">{price}</p>
          </Card>
        ))}
      </div>
    </>
  );
}
