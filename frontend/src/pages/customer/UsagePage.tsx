import { MessageSquare, PhoneCall, Wifi } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Card, PageHeader, PhaseNotice, StatCard } from '../../components/ui';

const PREVIEW_DAILY = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day, i) => ({
  day,
  gb: [1.1, 1.4, 0.9, 1.8, 1.3, 2.0, 1.6][i],
}));

export function UsagePage() {
  return (
    <>
      <PageHeader
        title="Usage"
        description="Track data, voice and SMS consumption and set usage caps."
      />
      <PhaseNotice phase={2}>
        Real-time balances from the usage mediation service and usage caps with alerts will appear
        here.
      </PhaseNotice>
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Data"
          value="0.8 / 2 GB"
          icon={Wifi}
          progress={40}
          hint="Resets daily at midnight"
        />
        <StatCard
          label="Voice"
          value="Unlimited"
          icon={PhoneCall}
          tone="accent"
          hint="37 min used today"
        />
        <StatCard
          label="SMS"
          value="96 / 100"
          icon={MessageSquare}
          tone="amber"
          progress={4}
          hint="Daily allowance"
        />
      </div>
      <Card
        className="mt-6"
        title="Data usage — last 7 days"
        description="Preview chart (Recharts)"
      >
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={PREVIEW_DAILY} margin={{ left: -16 }}>
              <CartesianGrid vertical={false} stroke="#e2e8f0" />
              <XAxis dataKey="day" tickLine={false} axisLine={false} fontSize={12} />
              <YAxis unit=" GB" tickLine={false} axisLine={false} fontSize={12} />
              <Tooltip cursor={{ fill: '#eef4ff' }} formatter={(v) => [`${v} GB`, 'Data']} />
              <Bar dataKey="gb" fill="#3b6ef6" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </>
  );
}
